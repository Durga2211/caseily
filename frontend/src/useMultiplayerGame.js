import { useState, useEffect, useRef, useCallback } from 'react';

const API_URL = import.meta.env.VITE_API_URL || '';
const WS_URL = (API_URL || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8000')).replace(/^http/, 'ws');

export function useMultiplayerGame(gameType, onActionReceived, options = {}) {
  const initialRoom = (options?.initialRoomCode || '').trim().toUpperCase();
  const [mode, setMode] = useState(initialRoom ? 'online' : 'menu'); // menu, local_ai, online
  const [roomCodeInput, setRoomCodeInput] = useState(initialRoom);
  const [roomCode, setRoomCode] = useState('');
  const [connected, setConnected] = useState(false);
  const [playerNum, setPlayerNum] = useState(null);
  const playerNumRef = useRef(null);
  const [playersCount, setPlayersCount] = useState(0);
  const [error, setError] = useState(null);

  const ws = useRef(null);
  const pollTimer = useRef(null);
  const lastSeqRef = useRef(0);
  const activeRoomKeyRef = useRef('');
  const onActionRef = useRef(onActionReceived);
  const autoJoinedRef = useRef(false);

  useEffect(() => {
    playerNumRef.current = playerNum;
  }, [playerNum]);

  useEffect(() => {
    onActionRef.current = onActionReceived;
  }, [onActionReceived]);

  const stopPolling = () => {
    if (pollTimer.current) {
      clearInterval(pollTimer.current);
      pollTimer.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopPolling();
      if (ws.current) ws.current.close();
    };
  }, []);

  const deliverAction = (action, sender, seq) => {
    if (typeof seq === 'number') {
      if (seq <= lastSeqRef.current) return;
      lastSeqRef.current = seq;
    }
    if (sender !== playerNumRef.current && onActionRef.current) {
      onActionRef.current(action);
    }
  };

  const connectRoom = useCallback(async (rawCode) => {
    const cleanCode = (rawCode || '').trim().toUpperCase();
    if (!cleanCode) return;

    stopPolling();
    if (ws.current) {
      ws.current.close();
      ws.current = null;
    }

    const roomKey = `${gameType}_${cleanCode}`;
    activeRoomKeyRef.current = roomKey;
    lastSeqRef.current = 0;
    setRoomCode(cleanCode);
    setError(null);

    // 1) Register via HTTP so rooms & invites work even without persistent WebSockets
    let assignedPlayer = 1;
    try {
      const res = await fetch(`${API_URL}/api/games/rooms/${encodeURIComponent(roomKey)}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setError(d.detail || 'Room is full or unavailable.');
        setConnected(false);
        return;
      }
      const data = await res.json();
      assignedPlayer = data.player || 1;
      playerNumRef.current = assignedPlayer;
      setPlayerNum(assignedPlayer);
      setPlayersCount(data.count || 1);
      lastSeqRef.current = Number(data.seq || 0);
      setConnected(true);
    } catch {
      // Fallback gracefully if HTTP join isn't reachable yet
    }

    // 2) Open WebSocket for instant updates if available
    try {
      const socket = new WebSocket(`${WS_URL}/api/games/ws/${encodeURIComponent(roomKey)}`);
      socket.onopen = () => {
        setConnected(true);
        setError(null);
      };
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'init') {
            if (!playerNumRef.current && data.player) {
              playerNumRef.current = data.player;
              setPlayerNum(data.player);
            }
          } else if (data.type === 'player_joined') {
            setPlayersCount(prev => Math.max(prev, data.count || 1));
          } else if (data.type === 'player_left') {
            setPlayersCount(data.count || 1);
            if ((data.count || 0) < 2) setError('Opponent left the game.');
          } else if (data.type === 'action') {
            deliverAction(data.action, data.sender, data.seq);
          } else if (data.type === 'error') {
            setError(data.message);
            socket.close();
          }
        } catch {}
      };
      ws.current = socket;
    } catch {}

    // 3) Lightweight HTTP poll keeps rooms synced even across serverless proxies
    pollTimer.current = setInterval(async () => {
      try {
        const p = playerNumRef.current || assignedPlayer || 1;
        const r = await fetch(`${API_URL}/api/games/rooms/${encodeURIComponent(roomKey)}/poll?since=${lastSeqRef.current}&player=${p}`, { cache: 'no-store' });
        if (!r.ok) return;
        const d = await r.json();
        if (typeof d.count === 'number') {
          setPlayersCount(d.count);
        }
        if (Array.isArray(d.actions)) {
          for (const item of d.actions) {
            deliverAction(item.action, item.sender, item.seq);
          }
        }
      } catch {}
    }, 1100);
  }, [gameType]);

  const createRoom = useCallback(() => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    setMode('online');
    connectRoom(code);
  }, [connectRoom]);

  const joinRoom = useCallback((code) => {
    if (!code || !code.trim()) return;
    setMode('online');
    connectRoom(code);
  }, [connectRoom]);

  useEffect(() => {
    if (initialRoom && !autoJoinedRef.current) {
      autoJoinedRef.current = true;
      connectRoom(initialRoom);
    }
  }, [initialRoom, connectRoom]);

  const sendAction = useCallback((action) => {
    const roomKey = activeRoomKeyRef.current;
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type: 'action', action }));
      return;
    }
    if (roomKey) {
      fetch(`${API_URL}/api/games/rooms/${encodeURIComponent(roomKey)}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sender: playerNumRef.current || 1, action })
      }).catch(() => {});
    }
  }, []);

  const leaveRoom = useCallback(() => {
    stopPolling();
    const roomKey = activeRoomKeyRef.current;
    if (roomKey && playerNumRef.current) {
      fetch(`${API_URL}/api/games/rooms/${encodeURIComponent(roomKey)}/leave`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ player: playerNumRef.current })
      }).catch(() => {});
    }
    activeRoomKeyRef.current = '';
    if (ws.current) {
      ws.current.close();
      ws.current = null;
    }
    setMode('menu');
    setRoomCode('');
    setRoomCodeInput('');
    setConnected(false);
    setPlayerNum(null);
    playerNumRef.current = null;
    setPlayersCount(0);
    setError(null);
  }, []);

  const getInviteUrl = useCallback(() => {
    const slug = options?.gameSlug || gameType;
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return roomCode ? `${base}/insider-game/${slug}?room=${encodeURIComponent(roomCode)}` : `${base}/insider-game/${slug}`;
  }, [gameType, options?.gameSlug, roomCode]);

  return {
    mode, setMode,
    roomCodeInput, setRoomCodeInput,
    roomCode, connected, playerNum, playersCount, error,
    createRoom, joinRoom, leaveRoom, sendAction, getInviteUrl
  };
}
