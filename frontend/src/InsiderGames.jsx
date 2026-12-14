import React from 'react'
import { useMultiplayerGame } from './useMultiplayerGame'

function MultiplayerMenu({ title, multi, children, soloLabel = '👤 Play vs Computer', friendLabel = '🌐 Play vs Friend (Invite)' }) {
  const [inviteCopied, setInviteCopied] = React.useState(false)

  const handleShareInvite = () => {
    const inviteUrl = multi.getInviteUrl ? multi.getInviteUrl() : window.location.href
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(inviteUrl).catch(() => {})
    }
    setInviteCopied(true)
    setTimeout(() => setInviteCopied(false), 2500)
    if (navigator.share) {
      navigator.share({
        title: `Join me in ${title} on Caseily!`,
        text: `Tap this link to play ${title} together (Room: ${multi.roomCode}):`,
        url: inviteUrl
      }).catch(() => {})
    }
  }

  if (multi.mode === 'menu') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', width: '100%', padding: '20px' }}>
        <h3 style={{ margin: 0, fontSize: '20px', color: 'var(--ink-strong)' }}>{title}</h3>
        <button onClick={() => multi.setMode('local_ai')} style={{ width: '100%', maxWidth: '260px', padding: '13px', borderRadius: '14px', background: 'linear-gradient(135deg, #0b1120, #1e3a8a)', color: '#fff', border: 'none', fontWeight: '800', cursor: 'pointer', fontSize: '14px' }}>{soloLabel}</button>
        <button onClick={() => multi.setMode('online')} style={{ width: '100%', maxWidth: '260px', padding: '13px', borderRadius: '14px', background: 'transparent', border: '2px solid var(--accent)', color: 'var(--accent)', fontWeight: '800', cursor: 'pointer', fontSize: '14px' }}>{friendLabel}</button>
      </div>
    )
  }

  if (multi.mode === 'online' && !multi.connected) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', width: '100%', padding: '20px' }}>
        <button onClick={multi.createRoom} style={{ width: '100%', maxWidth: '260px', padding: '13px', borderRadius: '14px', background: 'linear-gradient(135deg, #0b1120, #1e3a8a)', color: '#fff', border: 'none', fontWeight: '800', cursor: 'pointer', fontSize: '14px' }}>🔗 Create Invite Room</button>
        <div style={{ display: 'flex', gap: '8px', width: '100%', maxWidth: '260px' }}>
          <input
            placeholder="Enter Room Code"
            value={multi.roomCodeInput}
            onChange={e => multi.setRoomCodeInput(e.target.value)}
            style={{ flex: 1, padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--ink-strong)', minWidth: '0', textTransform: 'uppercase' }}
          />
          <button onClick={() => multi.joinRoom(multi.roomCodeInput)} style={{ padding: '10px 16px', borderRadius: '10px', background: 'var(--ink-strong)', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: '700' }}>Join</button>
        </div>
        {multi.error && <div style={{ color: '#ef4444', fontSize: '14px', textAlign: 'center' }}>{multi.error}</div>}
        <button onClick={multi.leaveRoom} style={{ background: 'transparent', border: 'none', color: 'var(--ink-muted)', cursor: 'pointer', marginTop: '8px', textDecoration: 'underline' }}>Back</button>
      </div>
    )
  }

  if (multi.mode === 'online' && multi.connected && multi.playersCount < 2) {
    const inviteUrl = multi.getInviteUrl ? multi.getInviteUrl() : window.location.href
    const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`Join me for ${title} on Caseily! Room: ${multi.roomCode} -> ${inviteUrl}`)}`
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px', width: '100%', maxWidth: '340px', padding: '22px 18px', textAlign: 'center', background: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border)' }}>
        <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--ink-muted)' }}>Invite a Friend to Play</div>
        <div style={{ fontSize: '15px', color: 'var(--ink-strong)' }}>
          Room Code:
          <strong style={{ display: 'block', fontSize: '30px', letterSpacing: '5px', color: 'var(--accent)', margin: '6px 0' }}>{multi.roomCode}</strong>
        </div>
        <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
          <button
            type="button"
            onClick={handleShareInvite}
            style={{ flex: 1, padding: '11px 12px', borderRadius: '999px', background: '#172554', color: '#fff', border: 'none', fontWeight: '800', fontSize: '12.5px', cursor: 'pointer' }}
          >
            {inviteCopied ? '✓ Link Copied!' : '🔗 Copy Invite Link'}
          </button>
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{ padding: '11px 14px', borderRadius: '999px', background: '#16a34a', color: '#fff', fontWeight: '800', fontSize: '12.5px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
          >
            WhatsApp ↗
          </a>
        </div>
        <div style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>Waiting for friend to open link or enter code...</div>
        <button onClick={multi.leaveRoom} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', textDecoration: 'underline', fontWeight: '700', fontSize: '13px' }}>Cancel</button>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', alignItems: 'center' }}>
      {multi.mode === 'online' && (
         <div style={{ width: '100%', maxWidth: '370px', display: 'flex', justifyContent: 'space-between', marginBottom: '14px', padding: '10px 14px', background: 'var(--bg-card)', borderRadius: '14px', border: '1px solid var(--border)', alignItems: 'center', gap: '8px' }}>
           <div style={{ fontSize: '13px', fontWeight: '800' }}>
             <span style={{ color: multi.playerNum === 1 ? 'var(--accent)' : 'var(--ink-muted)' }}>{multi.playerNum === 1 ? 'You (P1)' : 'P1'}</span>
             {' vs '}
             <span style={{ color: multi.playerNum === 2 ? '#ef4444' : 'var(--ink-muted)' }}>{multi.playerNum === 2 ? 'You (P2)' : 'P2'}</span>
           </div>
           <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
             <button type="button" onClick={handleShareInvite} style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '999px', padding: '4px 9px', fontSize: '11px', fontWeight: '800', color: 'var(--accent)', cursor: 'pointer' }}>
               {inviteCopied ? '✓ Copied' : `🔗 ${multi.roomCode}`}
             </button>
             <button onClick={multi.leaveRoom} style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '11.5px', fontWeight: '800' }}>LEAVE</button>
           </div>
         </div>
      )}
      {children}
    </div>
  )
}

// ═══════════════════════════════════════════════════════
// TIC TAC TOE
// ═══════════════════════════════════════════════════════
export function TicTacToeGame({ initialRoomCode = '' } = {}) {
  const [board, setBoard] = React.useState(Array(9).fill(null))
  const [isPlayerTurn, setIsPlayerTurn] = React.useState(true)
  const [gameOver, setGameOver] = React.useState(false)
  const [result, setResult] = React.useState(null)

  const stateRef = React.useRef({ board, isPlayerTurn, gameOver });
  React.useEffect(() => { stateRef.current = { board, isPlayerTurn, gameOver } }, [board, isPlayerTurn, gameOver]);

  const multi = useMultiplayerGame('ttt', (action) => {
    if (action.type === 'move') {
      applyMove(action.index, false);
    } else if (action.type === 'reset') {
      localReset();
    }
  }, { gameSlug: 'tic-tac-toe', initialRoomCode });

  React.useEffect(() => {
    if (multi.mode === 'online' && multi.connected && multi.playersCount === 2 && multi.playerNum === 1) {
      localReset();
      multi.sendAction({ type: 'reset' });
    }
  }, [multi.mode, multi.connected, multi.playersCount]);

  const checkWinner = (b) => {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
    for (const [a,bb,c] of lines) {
      if (b[a] && b[a] === b[bb] && b[a] === b[c]) return b[a]
    }
    return null
  }

  const minimax = (b, isMax) => {
    const winner = checkWinner(b)
    if (winner === 'O') return 10
    if (winner === 'X') return -10
    if (b.every(c => c !== null)) return 0
    if (isMax) {
      let best = -Infinity
      for (let i = 0; i < 9; i++) {
        if (!b[i]) { b[i] = 'O'; best = Math.max(best, minimax(b, false)); b[i] = null }
      }
      return best
    } else {
      let best = Infinity
      for (let i = 0; i < 9; i++) {
        if (!b[i]) { b[i] = 'X'; best = Math.min(best, minimax(b, true)); b[i] = null }
      }
      return best
    }
  }

  const aiMove = React.useCallback((currentBoard) => {
    let bestVal = -Infinity, bestMove = -1
    for (let i = 0; i < 9; i++) {
      if (!currentBoard[i]) {
        currentBoard[i] = 'O'
        const val = minimax(currentBoard, false)
        currentBoard[i] = null
        if (val > bestVal) { bestVal = val; bestMove = i }
      }
    }
    if (bestMove !== -1) {
      applyMove(bestMove, false, currentBoard)
    }
  }, [])

  const applyMove = (i, isMyMove, customBoard = null) => {
    const curState = stateRef.current;
    if (curState.gameOver) return;
    
    const newBoard = [...(customBoard || curState.board)];
    
    let piece;
    if (multi.mode === 'online') {
      piece = isMyMove 
        ? (multi.playerNum === 1 ? 'X' : 'O') 
        : (multi.playerNum === 1 ? 'O' : 'X');
    } else {
      piece = isMyMove ? 'X' : 'O';
    }
    
    newBoard[i] = piece;
    
    stateRef.current.board = newBoard;
    
    setBoard(newBoard);

    const w = checkWinner(newBoard);
    if (w) {
      setGameOver(true);
      if (multi.mode === 'online') {
         setResult(w === (multi.playerNum === 1 ? 'X' : 'O') ? 'win' : 'lose');
      } else {
         setResult(w === 'X' ? 'win' : 'lose');
      }
      return;
    }
    if (newBoard.every(c => c !== null)) {
      setGameOver(true);
      setResult('draw');
      return;
    }

    if (multi.mode === 'online') {
       stateRef.current.isPlayerTurn = !curState.isPlayerTurn;
       setIsPlayerTurn(stateRef.current.isPlayerTurn);
    } else {
       if (isMyMove) {
          setIsPlayerTurn(false);
          setTimeout(() => aiMove(newBoard), 400);
       } else {
          setIsPlayerTurn(true);
       }
    }
  }

  const handleClick = (i) => {
    if (stateRef.current.board[i] || stateRef.current.gameOver) return;
    if (multi.mode === 'online') {
       const isMyTurn = (stateRef.current.isPlayerTurn && multi.playerNum === 1) || (!stateRef.current.isPlayerTurn && multi.playerNum === 2);
       if (!isMyTurn) return;
       multi.sendAction({ type: 'move', index: i });
       applyMove(i, true);
    } else {
       if (!stateRef.current.isPlayerTurn) return;
       applyMove(i, true);
    }
  }

  const localReset = () => {
    setBoard(Array(9).fill(null));
    setIsPlayerTurn(true);
    setGameOver(false);
    setResult(null);
  }

  const resetGame = () => {
    localReset();
    if (multi.mode === 'online') {
      multi.sendAction({ type: 'reset' });
    }
  }

  const getStatusText = () => {
    if (gameOver) {
       return result === 'win' ? '🎉 You Win!' : result === 'lose' ? '😞 You Lost!' : "🤝 It's a Draw!";
    }
    if (multi.mode === 'online') {
       const isMyTurn = (isPlayerTurn && multi.playerNum === 1) || (!isPlayerTurn && multi.playerNum === 2);
       return isMyTurn ? 'Your turn!' : "Opponent's turn...";
    } else {
       return isPlayerTurn ? 'Your turn (X)' : 'Computer thinking...';
    }
  }

  return (
    <MultiplayerMenu title="Tic Tac Toe" multi={multi}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
        <div style={{ fontSize: '14px', fontWeight: '700', color: gameOver ? 'var(--accent)' : 'var(--ink-muted)', textAlign: 'center', minHeight: '20px' }}>
          {getStatusText()}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', width: '240px' }}>
          {board.map((cell, i) => (
            <button key={i} onClick={() => handleClick(i)} style={{ width: '76px', height: '76px', borderRadius: '14px', border: '2px solid var(--border)', background: cell ? (cell === 'X' ? 'rgba(30,95,209,0.1)' : 'rgba(239,68,68,0.1)') : 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', fontWeight: '900', cursor: cell || gameOver ? 'default' : 'pointer', color: cell === 'X' ? 'var(--accent)' : '#ef4444', transition: 'all 0.15s ease' }}>
              {cell}
            </button>
          ))}
        </div>
        {gameOver && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <button onClick={resetGame} style={{ background: 'var(--accent)', color: '#fff', border: 'none', padding: '12px 32px', borderRadius: '12px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', boxShadow: 'var(--shadow-btn)' }}>Play Again</button>
          </div>
        )}
      </div>
    </MultiplayerMenu>
  )
}

// ═══════════════════════════════════════════════════════
// CONNECT FOUR
// ═══════════════════════════════════════════════════════
export function ConnectFourGame({ initialRoomCode = '' } = {}) {
  const ROWS = 6, COLS = 7
  const createEmptyBoard = () => Array(ROWS).fill(null).map(() => Array(COLS).fill(null))
  const [board, setBoard] = React.useState(createEmptyBoard())
  const [isPlayerTurn, setIsPlayerTurn] = React.useState(true)
  const [gameOver, setGameOver] = React.useState(false)
  const [result, setResult] = React.useState(null)

  const stateRef = React.useRef({ board, isPlayerTurn, gameOver });
  React.useEffect(() => { stateRef.current = { board, isPlayerTurn, gameOver } }, [board, isPlayerTurn, gameOver]);

  const multi = useMultiplayerGame('c4', (action) => {
    if (action.type === 'move') {
      applyMove(action.col, false);
    } else if (action.type === 'reset') {
      localReset();
    }
  }, { gameSlug: 'connect-four', initialRoomCode });

  React.useEffect(() => {
    if (multi.mode === 'online' && multi.connected && multi.playersCount === 2 && multi.playerNum === 1) {
      localReset();
      multi.sendAction({ type: 'reset' });
    }
  }, [multi.mode, multi.connected, multi.playersCount]);

  const checkWin = (b, player) => {
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (c + 3 < COLS && b[r][c] === player && b[r][c+1] === player && b[r][c+2] === player && b[r][c+3] === player) return true
      if (r + 3 < ROWS && b[r][c] === player && b[r+1][c] === player && b[r+2][c] === player && b[r+3][c] === player) return true
      if (r + 3 < ROWS && c + 3 < COLS && b[r][c] === player && b[r+1][c+1] === player && b[r+2][c+2] === player && b[r+3][c+3] === player) return true
      if (r + 3 < ROWS && c - 3 >= 0 && b[r][c] === player && b[r+1][c-1] === player && b[r+2][c-2] === player && b[r+3][c-3] === player) return true
    }
    return false
  }

  const getAvailableRow = (b, col) => { for (let r = ROWS - 1; r >= 0; r--) { if (!b[r][col]) return r } return -1 }

  const dropPiece = (b, col, player) => {
    const row = getAvailableRow(b, col)
    if (row === -1) return null
    const newBoard = b.map(r => [...r])
    newBoard[row][col] = player
    return newBoard
  }

  const aiMove = React.useCallback((currentBoard) => {
    for (let c = 0; c < COLS; c++) {
      const nb = dropPiece(currentBoard, c, 'Y')
      if (nb && checkWin(nb, 'Y')) {
        applyMove(c, false, currentBoard)
        return
      }
    }
    for (let c = 0; c < COLS; c++) {
      const nb = dropPiece(currentBoard, c, 'R')
      if (nb && checkWin(nb, 'R')) {
        applyMove(c, false, currentBoard)
        return
      }
    }
    const preferred = [3, 2, 4, 1, 5, 0, 6]
    for (const c of preferred) {
      const row = getAvailableRow(currentBoard, c)
      if (row !== -1) {
        applyMove(c, false, currentBoard)
        return
      }
    }
  }, [])

  const applyMove = (col, isMyMove, customBoard = null) => {
    const curState = stateRef.current;
    if (curState.gameOver) return;
    
    let piece;
    if (multi.mode === 'online') {
      piece = isMyMove 
        ? (multi.playerNum === 1 ? 'R' : 'Y') 
        : (multi.playerNum === 1 ? 'Y' : 'R');
    } else {
      piece = isMyMove ? 'R' : 'Y';
    }

    const newBoard = dropPiece(customBoard || curState.board, col, piece);
    if (!newBoard) return;
    
    stateRef.current.board = newBoard;
    
    setBoard(newBoard);

    if (checkWin(newBoard, piece)) {
      setGameOver(true);
      if (multi.mode === 'online') {
         setResult(isMyMove ? 'win' : 'lose');
      } else {
         setResult(isMyMove ? 'win' : 'lose');
      }
      return;
    }
    if (newBoard.every(row => row.every(cell => cell !== null))) {
      setGameOver(true);
      setResult('draw');
      return;
    }

    if (multi.mode === 'online') {
       stateRef.current.isPlayerTurn = !curState.isPlayerTurn;
       setIsPlayerTurn(stateRef.current.isPlayerTurn);
    } else {
       if (isMyMove) {
          setIsPlayerTurn(false);
          setTimeout(() => aiMove(newBoard), 500);
       } else {
          setIsPlayerTurn(true);
       }
    }
  }

  const handleClick = (col) => {
    if (stateRef.current.gameOver) return;
    if (multi.mode === 'online') {
       const isMyTurn = (stateRef.current.isPlayerTurn && multi.playerNum === 1) || (!stateRef.current.isPlayerTurn && multi.playerNum === 2);
       if (!isMyTurn) return;
       const row = getAvailableRow(stateRef.current.board, col)
       if (row === -1) return;
       multi.sendAction({ type: 'move', col });
       applyMove(col, true);
    } else {
       if (!stateRef.current.isPlayerTurn) return;
       const row = getAvailableRow(stateRef.current.board, col)
       if (row === -1) return;
       applyMove(col, true);
    }
  }

  const localReset = () => {
    setBoard(createEmptyBoard());
    setIsPlayerTurn(true);
    setGameOver(false);
    setResult(null);
  }

  const resetGame = () => {
    localReset();
    if (multi.mode === 'online') {
      multi.sendAction({ type: 'reset' });
    }
  }

  const getStatusText = () => {
    if (gameOver) {
       return result === 'win' ? '🎉 You Win!' : result === 'lose' ? '😞 You Lost!' : "🤝 It's a Draw!";
    }
    if (multi.mode === 'online') {
       const isMyTurn = (isPlayerTurn && multi.playerNum === 1) || (!isPlayerTurn && multi.playerNum === 2);
       return isMyTurn ? 'Your turn!' : "Opponent's turn...";
    } else {
       return isPlayerTurn ? 'Your turn (🔴)' : 'Computer thinking...';
    }
  }

  return (
    <MultiplayerMenu title="Connect Four" multi={multi}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
        <div style={{ fontSize: '14px', fontWeight: '700', color: gameOver ? 'var(--accent)' : 'var(--ink-muted)', textAlign: 'center', minHeight: '20px' }}>
          {getStatusText()}
        </div>
        <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
          {Array(COLS).fill(null).map((_, c) => (
            <button key={c} onClick={() => handleClick(c)} style={{ width: '42px', height: '24px', borderRadius: '8px 8px 0 0', background: 'var(--bg-card)', border: '1px solid var(--border)', borderBottom: 'none', cursor: gameOver ? 'default' : 'pointer', fontSize: '10px', color: 'var(--accent)', fontWeight: '700' }}>▼</button>
          ))}
        </div>
        <div style={{ background: 'var(--accent)', borderRadius: '12px', padding: '8px', display: 'inline-block' }}>
          {board.map((row, r) => (
            <div key={r} style={{ display: 'flex', gap: '4px', marginBottom: r < ROWS - 1 ? '4px' : 0 }}>
              {row.map((cell, c) => (
                <div key={c} style={{ width: '38px', height: '38px', borderRadius: '50%', background: cell === 'R' ? '#ef4444' : cell === 'Y' ? '#facc15' : '#fff', border: cell ? 'none' : '2px solid rgba(255,255,255,0.3)', transition: 'background 0.2s ease', boxShadow: cell ? 'inset 0 2px 4px rgba(0,0,0,0.2)' : 'none' }}></div>
              ))}
            </div>
          ))}
        </div>
        {gameOver && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
            <button onClick={resetGame} style={{ background: 'var(--accent)', color: '#fff', border: 'none', padding: '12px 32px', borderRadius: '12px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', boxShadow: 'var(--shadow-btn)' }}>Play Again</button>
          </div>
        )}
      </div>
    </MultiplayerMenu>
  )
}

// ═══════════════════════════════════════════════════════
// MEMORY MATCH
// ═══════════════════════════════════════════════════════
export function MemoryMatchGame({ initialRoomCode = '' } = {}) {
  const emojis = ['🍎', '🍊', '🍋', '🍇', '🍓', '🫐', '🥝', '🍑']
  const [cards, setCards] = React.useState([])
  const [flipped, setFlipped] = React.useState([])
  const [matched, setMatched] = React.useState([])
  const [moves, setMoves] = React.useState(0)
  const [gameOver, setGameOver] = React.useState(false)
  const [locked, setLocked] = React.useState(false)
  
  const [isPlayerTurn, setIsPlayerTurn] = React.useState(true) // P1 starts
  const [scores, setScores] = React.useState({ 1: 0, 2: 0 })

  const stateRef = React.useRef({ cards, flipped, matched, locked, isPlayerTurn, scores, gameOver });
  React.useEffect(() => { stateRef.current = { cards, flipped, matched, locked, isPlayerTurn, scores, gameOver } }, [cards, flipped, matched, locked, isPlayerTurn, scores, gameOver]);

  const multi = useMultiplayerGame('memory', (action) => {
    if (action.type === 'sync_cards') {
      setCards(action.cards);
    } else if (action.type === 'flip') {
      applyFlip(action.index, false);
    } else if (action.type === 'reset') {
      if (action.cards) setCards(action.cards);
      localReset(true);
    }
  }, { gameSlug: 'memory-match', initialRoomCode });

  React.useEffect(() => {
    if (multi.mode !== 'online') {
      const shuffled = [...emojis, ...emojis].sort(() => Math.random() - 0.5).map((emoji, i) => ({ id: i, emoji }))
      setCards(shuffled)
    } else if (multi.connected && multi.playersCount === 2 && multi.playerNum === 1) {
      // Host generates and sends cards
      const shuffled = [...emojis, ...emojis].sort(() => Math.random() - 0.5).map((emoji, i) => ({ id: i, emoji }))
      setCards(shuffled);
      multi.sendAction({ type: 'sync_cards', cards: shuffled });
    }
  }, [multi.mode, multi.connected, multi.playersCount])

  const applyFlip = (index, isMyMove) => {
    const curState = stateRef.current;
    if (curState.locked || curState.flipped.includes(index) || curState.matched.includes(index) || curState.gameOver) return;
    
    const newFlipped = [...curState.flipped, index];
    stateRef.current.flipped = newFlipped;
    setFlipped(newFlipped);

    if (newFlipped.length === 2) {
      setMoves(m => m + 1);
      setLocked(true);
      
      if (curState.cards[newFlipped[0]].emoji === curState.cards[newFlipped[1]].emoji) {
        const newMatched = [...curState.matched, newFlipped[0], newFlipped[1]];
        stateRef.current.matched = newMatched;
        setMatched(newMatched);
        stateRef.current.flipped = [];
        setFlipped([]);
        stateRef.current.locked = false;
        setLocked(false);
        
        // Add score to current player
        const activePlayer = curState.isPlayerTurn ? 1 : 2;
        const newScores = { ...curState.scores, [activePlayer]: curState.scores[activePlayer] + 1 };
        setScores(newScores);

        if (newMatched.length === curState.cards.length) { 
           setGameOver(true);
        }
      } else {
        setTimeout(() => { 
           stateRef.current.flipped = [];
           setFlipped([]); 
           stateRef.current.locked = false;
           setLocked(false);
           if (multi.mode === 'online') {
              stateRef.current.isPlayerTurn = !curState.isPlayerTurn;
              setIsPlayerTurn(stateRef.current.isPlayerTurn);
           }
        }, 800);
      }
    }
  }

  const handleFlip = (index) => {
    if (multi.mode === 'online') {
      const isMyTurn = (stateRef.current.isPlayerTurn && multi.playerNum === 1) || (!stateRef.current.isPlayerTurn && multi.playerNum === 2);
      if (!isMyTurn) return;
      multi.sendAction({ type: 'flip', index });
      applyFlip(index, true);
    } else {
      applyFlip(index, true);
    }
  }

  const localReset = (keepCards = false) => {
    if (!keepCards) {
      const shuffled = [...emojis, ...emojis].sort(() => Math.random() - 0.5).map((emoji, i) => ({ id: i, emoji }))
      setCards(shuffled);
    }
    setFlipped([]); setMatched([]); setMoves(0); setGameOver(false); setLocked(false);
    setIsPlayerTurn(true); setScores({ 1: 0, 2: 0 });
  }

  const resetGame = () => {
    if (multi.mode === 'online') {
      if (multi.playerNum === 1) {
        const shuffled = [...emojis, ...emojis].sort(() => Math.random() - 0.5).map((emoji, i) => ({ id: i, emoji }))
        setCards(shuffled);
        localReset(true);
        multi.sendAction({ type: 'reset', cards: shuffled });
      }
    } else {
      localReset();
    }
  }

  const getStatusText = () => {
    if (gameOver) {
       if (multi.mode === 'online') {
         if (scores[1] === scores[2]) return "🤝 It's a Tie!";
         return scores[multi.playerNum] > scores[multi.playerNum === 1 ? 2 : 1] ? '🎉 You Win!' : '😞 You Lost!';
       }
       return '🎉 ALL PAIRS FOUND!';
    }
    if (multi.mode === 'online') {
       const isMyTurn = (isPlayerTurn && multi.playerNum === 1) || (!isPlayerTurn && multi.playerNum === 2);
       return isMyTurn ? 'Your turn!' : "Opponent's turn...";
    } else {
       return 'Find matching pairs!';
    }
  }

  return (
    <MultiplayerMenu title="Memory Match" multi={multi}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
        <div style={{ fontSize: '14px', fontWeight: '700', color: gameOver ? 'var(--accent)' : 'var(--ink-muted)', textAlign: 'center', minHeight: '20px' }}>
          {getStatusText()}
        </div>
        
        {multi.mode === 'online' ? (
          <div style={{ display: 'flex', gap: '20px', fontSize: '14px', fontWeight: '700' }}>
             <span style={{ color: multi.playerNum === 1 ? 'var(--accent)' : 'inherit' }}>P1 Score: {scores[1]}</span>
             <span style={{ color: multi.playerNum === 2 ? '#ef4444' : 'inherit' }}>P2 Score: {scores[2]}</span>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '20px', fontSize: '14px', fontWeight: '700', color: 'var(--ink-muted)' }}>
            <span>Moves: {moves}</span>
            <span>Pairs: {matched.length / 2}/{emojis.length}</span>
          </div>
        )}
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', width: '280px' }}>
          {cards.map((card, i) => {
            const isFlipped = flipped.includes(i) || matched.includes(i)
            return (
              <button key={i} onClick={() => handleFlip(i)} style={{ width: '64px', height: '64px', borderRadius: '12px', border: `2px solid ${matched.includes(i) ? '#10b981' : 'var(--border)'}`, background: isFlipped ? (matched.includes(i) ? 'rgba(16,185,129,0.1)' : 'var(--bg-card)') : 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', cursor: isFlipped ? 'default' : 'pointer', transition: 'all 0.3s ease', transform: isFlipped ? 'rotateY(0deg)' : 'rotateY(180deg)' }}>
                {isFlipped ? card.emoji : '?'}
              </button>
            )
          })}
        </div>
        {gameOver && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
            {multi.mode !== 'online' || multi.playerNum === 1 ? (
              <button onClick={resetGame} style={{ background: 'var(--accent)', color: '#fff', border: 'none', padding: '12px 32px', borderRadius: '12px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', boxShadow: 'var(--shadow-btn)' }}>Play Again</button>
            ) : (
              <div style={{ fontSize: '14px', color: 'var(--ink-muted)' }}>Waiting for P1 to restart...</div>
            )}
          </div>
        )}
      </div>
    </MultiplayerMenu>
  )
}

// ═══════════════════════════════════════════════════════
// WATER COLOR SORT
// ═══════════════════════════════════════════════════════
const CAPACITY = 4;
const STORAGE_KEY = 'caseily_watersort_level';

function isSolvedWaterState(ts) {
  return ts.every(t => t.length === 0 || (t.length === CAPACITY && t.every(c => c === t[0])));
}

function solveWaterBFS(state, maxVisits = 4500) {
  const serialize = (ts) => ts.map(t => t.join(',')).sort().join('|');
  const queue = [state];
  const visited = new Set([serialize(state)]);
  let count = 0;

  while (queue.length > 0) {
    const cur = queue.shift();
    if (isSolvedWaterState(cur)) return true;
    if (++count > maxVisits) return false;

    for (let i = 0; i < cur.length; i++) {
      if (cur[i].length === 0) continue;
      const src = cur[i];
      const color = src[src.length - 1];
      let colorCount = 0;
      for (let k = src.length - 1; k >= 0 && src[k] === color; k--) colorCount++;

      for (let j = 0; j < cur.length; j++) {
        if (i === j) continue;
        const dst = cur[j];
        if (dst.length === CAPACITY) continue;
        if (dst.length > 0 && dst[dst.length - 1] !== color) continue;
        if (dst.length === 0 && src.length === colorCount && src.length === CAPACITY) continue;

        const moveCount = Math.min(colorCount, CAPACITY - dst.length);
        const nextState = cur.map((t, idx) => {
          if (idx === i) return t.slice(0, t.length - moveCount);
          if (idx === j) return [...t, ...Array(moveCount).fill(color)];
          return t;
        });

        const key = serialize(nextState);
        if (!visited.has(key)) {
          visited.add(key);
          queue.push(nextState);
        }
      }
    }
  }
  return false;
}

function generateWaterPalette(numColors, lvl) {
  const palette = [];
  const offset = (lvl * 53) % 360;
  for (let i = 0; i < numColors; i++) {
    const hue = Math.round((offset + i * (360 / numColors)) % 360);
    palette.push({
      id: i,
      hue: hue,
      gradient: `linear-gradient(180deg, hsl(${hue}, 88%, 56%) 0%, hsl(${hue}, 82%, 42%) 100%)`,
      solid: `hsl(${hue}, 85%, 48%)`,
      glow: `hsla(${hue}, 90%, 55%, 0.45)`
    });
  }
  return palette;
}

function generateWaterLevel(lvl) {
  const numColors = Math.min(3 + Math.floor((lvl - 1) / 2), 8);
  const palette = generateWaterPalette(numColors, lvl);

  let candidate = null;
  let attempts = 0;

  while (attempts++ < 30) {
    const pool = [];
    for (let c = 0; c < numColors; c++) {
      for (let k = 0; k < CAPACITY; k++) pool.push(c);
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const candidateTubes = [];
    for (let c = 0; c < numColors; c++) {
      candidateTubes.push(pool.slice(c * CAPACITY, (c + 1) * CAPACITY));
    }
    candidateTubes.push([], []);

    if (isSolvedWaterState(candidateTubes)) continue;
    const hasPreSolved = candidateTubes.some(t => t.length === CAPACITY && t.every(c => c === t[0]));
    if (hasPreSolved && numColors > 3) continue;

    if (solveWaterBFS(candidateTubes)) {
      candidate = candidateTubes;
      break;
    }
  }

  if (!candidate) {
    let fallback = Array.from({ length: numColors }, (_, i) => [i, i, i, i]);
    fallback.push([], []);
    for (let step = 0; step < 50; step++) {
      const nonEmpties = fallback.map((t, idx) => ({ t, idx })).filter(o => o.t.length > 0);
      const { t: b, idx: bIdx } = nonEmpties[Math.floor(Math.random() * nonEmpties.length)];
      const color = b[b.length - 1];
      let streak = 0;
      for (let k = b.length - 1; k >= 0 && b[k] === color; k--) streak++;
      const validDest = fallback.map((t, idx) => ({ t, idx })).filter(o => o.idx !== bIdx && o.t.length < CAPACITY);
      if (validDest.length === 0) continue;
      const { idx: aIdx } = validDest[Math.floor(Math.random() * validDest.length)];
      const maxK = Math.min(streak, CAPACITY - fallback[aIdx].length);
      let allowed = [];
      if (b.length <= maxK) allowed.push(b.length);
      for (let k = 1; k < streak && k <= maxK; k++) allowed.push(k);
      if (allowed.length === 0) continue;
      const k = allowed[Math.floor(Math.random() * allowed.length)];
      fallback = fallback.map((t, idx) => {
        if (idx === bIdx) return t.slice(0, t.length - k);
        if (idx === aIdx) return [...t, ...Array(k).fill(color)];
        return t;
      });
    }
    candidate = fallback;
  }

  return { tubes: candidate, palette, numColors };
}

export function WaterSortGame() {
  const [level, setLevel] = React.useState(() => {
    return parseInt(localStorage.getItem(STORAGE_KEY) || '1', 10);
  });
  const [gameData, setGameData] = React.useState(() => generateWaterLevel(level));
  const [tubes, setTubes] = React.useState(gameData.tubes);
  const [initialTubes, setInitialTubes] = React.useState(gameData.tubes);
  const [palette, setPalette] = React.useState(gameData.palette);
  const [history, setHistory] = React.useState([]);
  const [moves, setMoves] = React.useState(0);
  const [selectedIdx, setSelectedIdx] = React.useState(null);
  const [isPouring, setIsPouring] = React.useState(false);
  const [pouringInfo, setPouringInfo] = React.useState(null); // { src, dst, dir, color }
  const [extraTubesCount, setExtraTubesCount] = React.useState(0);
  const [won, setWon] = React.useState(false);
  const audioCtxRef = React.useRef(null);

  const initAudio = () => {
    if (!audioCtxRef.current) {
      const AudioClass = window.AudioContext || window.webkitAudioContext;
      if (AudioClass) audioCtxRef.current = new AudioClass();
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  const playSfx = (type) => {
    if (!audioCtxRef.current) return;
    try {
      const ctx = audioCtxRef.current;
      const t = ctx.currentTime;
      if (type === 'tap') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, t);
        osc.frequency.exponentialRampToValueAtTime(620, t + 0.08);
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.linearRampToValueAtTime(0.01, t + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.08);
      } else if (type === 'pour') {
        for (let i = 0; i < 3; i++) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          const f = 380 + Math.random() * 240 + i * 110;
          osc.frequency.setValueAtTime(f, t + i * 0.06);
          osc.frequency.exponentialRampToValueAtTime(f * 1.4, t + i * 0.06 + 0.1);
          gain.gain.setValueAtTime(0.08, t + i * 0.06);
          gain.gain.linearRampToValueAtTime(0.001, t + i * 0.06 + 0.1);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t + i * 0.06);
          osc.stop(t + i * 0.06 + 0.1);
        }
      } else if (type === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t + idx * 0.1);
          gain.gain.setValueAtTime(0.16, t + idx * 0.1);
          gain.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.1 + 0.4);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t + idx * 0.1);
          osc.stop(t + idx * 0.1 + 0.4);
        });
      }
    } catch (e) {}
  };

  const loadLevel = (lvl) => {
    const data = generateWaterLevel(lvl);
    setGameData(data);
    setTubes(data.tubes);
    setInitialTubes(data.tubes);
    setPalette(data.palette);
    setHistory([]);
    setMoves(0);
    setSelectedIdx(null);
    setIsPouring(false);
    setPouringInfo(null);
    setExtraTubesCount(0);
    setWon(false);
  };

  const handleTubeClick = (idx) => {
    initAudio();
    if (isPouring || won) return;

    const tube = tubes[idx];

    // Nothing selected yet
    if (selectedIdx === null) {
      if (tube.length === 0) return;
      setSelectedIdx(idx);
      playSfx('tap');
      return;
    }

    // Clicked same tube -> deselect
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      playSfx('tap');
      return;
    }

    // Pour candidate
    const srcIdx = selectedIdx;
    const src = tubes[srcIdx];
    const dst = tubes[idx];

    const srcTop = src[src.length - 1];
    const dstTop = dst.length > 0 ? dst[dst.length - 1] : null;

    let srcCount = 0;
    for (let k = src.length - 1; k >= 0 && src[k] === srcTop; k--) srcCount++;

    const dstSpace = CAPACITY - dst.length;
    const isValid = dstSpace > 0 && (dst.length === 0 || dstTop === srcTop);

    if (isValid) {
      const amount = Math.min(srcCount, dstSpace);
      const dir = idx < srcIdx ? 'left' : 'right';

      setIsPouring(true);
      setSelectedIdx(null);
      setPouringInfo({ src: srcIdx, dst: idx, dir, color: srcTop });
      playSfx('pour');

      // Record undo history
      setHistory(prev => [...prev, { tubes: JSON.parse(JSON.stringify(tubes)), moves }]);

      setTimeout(() => {
        setTubes(prev => {
          const next = prev.map(t => [...t]);
          for (let i = 0; i < amount; i++) {
            next[srcIdx].pop();
            next[idx].push(srcTop);
          }
          return next;
        });
        setMoves(m => m + 1);
        setIsPouring(false);
        setPouringInfo(null);

        // Check Win
        setTimeout(() => {
          setTubes(currentTubes => {
            if (isSolvedWaterState(currentTubes)) {
              setWon(true);
              playSfx('win');
              const nextLvl = level + 1;
              localStorage.setItem(STORAGE_KEY, nextLvl.toString());
            }
            return currentTubes;
          });
        }, 100);
      }, 350);
    } else {
      if (dst.length > 0) {
        setSelectedIdx(idx);
        playSfx('tap');
      } else {
        setSelectedIdx(null);
      }
    }
  };

  const handleUndo = () => {
    initAudio();
    if (history.length === 0 || isPouring) return;
    const prev = history[history.length - 1];
    setHistory(h => h.slice(0, -1));
    setTubes(prev.tubes);
    setMoves(prev.moves);
    setSelectedIdx(null);
    playSfx('tap');
  };

  const handleRestart = () => {
    initAudio();
    if (isPouring) return;
    setTubes(JSON.parse(JSON.stringify(initialTubes)));
    setHistory([]);
    setMoves(0);
    setSelectedIdx(null);
    setWon(false);
    playSfx('tap');
  };

  const handleAddTube = () => {
    initAudio();
    if (extraTubesCount >= 2 || isPouring) return;
    setHistory(prev => [...prev, { tubes: JSON.parse(JSON.stringify(tubes)), moves }]);
    setTubes(prev => [...prev, []]);
    setExtraTubesCount(c => c + 1);
    playSfx('tap');
  };

  const handleNextLevel = () => {
    initAudio();
    const nextLvl = level + 1;
    setLevel(nextLvl);
    loadLevel(nextLvl);
  };

  return (
    <div style={{ width: '100%', maxWidth: '520px', display: 'flex', flexDirection: 'column', alignItems: 'center', userSelect: 'none' }}>
      {/* Top Header Row */}
      <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', padding: '0 4px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <span style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '6px 14px', borderRadius: '12px', fontSize: '13px', fontWeight: '800', color: 'var(--ink-strong)', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
            Level <strong style={{ color: 'var(--accent)' }}>{level}</strong>
          </span>
          <span style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '6px 14px', borderRadius: '12px', fontSize: '13px', fontWeight: '800', color: 'var(--ink-strong)', boxShadow: '0 2px 6px rgba(0,0,0,0.04)' }}>
            Moves <strong style={{ color: '#0ea5e9' }}>{moves}</strong>
          </span>
        </div>

        {/* Action Controls */}
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={handleUndo}
            disabled={history.length === 0 || isPouring}
            style={{ padding: '6px 12px', borderRadius: '10px', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--ink-strong)', fontWeight: '700', fontSize: '12px', cursor: history.length === 0 ? 'not-allowed' : 'pointer', opacity: history.length === 0 ? 0.4 : 1, display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            ↩️ Undo
          </button>
          <button
            onClick={handleRestart}
            disabled={isPouring}
            style={{ padding: '6px 12px', borderRadius: '10px', background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--ink-strong)', fontWeight: '700', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            🔄 Reset
          </button>
          <button
            onClick={handleAddTube}
            disabled={extraTubesCount >= 2 || isPouring}
            style={{ padding: '6px 12px', borderRadius: '10px', background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(139,92,246,0.15))', border: '1px solid rgba(59,130,246,0.3)', color: 'var(--accent)', fontWeight: '800', fontSize: '12px', cursor: extraTubesCount >= 2 ? 'not-allowed' : 'pointer', opacity: extraTubesCount >= 2 ? 0.4 : 1, display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            🧪 +Tube
          </button>
        </div>
      </div>

      {/* Glass Tubes Board */}
      <div style={{ width: '100%', minHeight: '320px', background: 'radial-gradient(ellipse at top, rgba(59,130,246,0.06), transparent 70%)', borderRadius: '24px', padding: '32px 12px 20px 12px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: '28px 16px', position: 'relative' }}>
        {tubes.map((tube, tubeIdx) => {
          const isSelected = selectedIdx === tubeIdx;
          const isPouringSrc = pouringInfo && pouringInfo.src === tubeIdx;
          const pourDir = pouringInfo ? pouringInfo.dir : 'right';

          let transform = 'translateY(0) scale(1)';
          let zIndex = 1;
          if (isSelected) {
            transform = 'translateY(-22px) scale(1.04)';
            zIndex = 10;
          } else if (isPouringSrc) {
            transform = pourDir === 'left' ? 'translateY(-28px) translateX(-10px) rotate(-38deg)' : 'translateY(-28px) translateX(10px) rotate(38deg)';
            zIndex = 20;
          }

          return (
            <div
              key={tubeIdx}
              onClick={() => handleTubeClick(tubeIdx)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                cursor: 'pointer',
                transition: 'transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1)',
                transform,
                zIndex
              }}
            >
              {/* Glass Rim Top Lip */}
              <div
                style={{
                  width: '58px',
                  height: '8px',
                  borderRadius: '4px',
                  background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.9) 0%, rgba(200, 220, 255, 0.4) 100%)',
                  border: '1px solid rgba(255, 255, 255, 0.7)',
                  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.12)',
                  zIndex: 3,
                  marginBottom: '-2px'
                }}
              />

              {/* Glass Tube Body */}
              <div
                style={{
                  position: 'relative',
                  width: '50px',
                  height: '170px',
                  borderRadius: '0 0 25px 25px',
                  border: isSelected ? '3px solid var(--accent)' : '3px solid rgba(255, 255, 255, 0.45)',
                  borderTop: 'none',
                  background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.04) 50%, rgba(255, 255, 255, 0.12) 100%)',
                  boxShadow: isSelected ? '0 12px 28px rgba(59, 130, 246, 0.35), inset 0 0 12px rgba(255, 255, 255, 0.3)' : '0 8px 20px rgba(0, 0, 0, 0.12), inset 0 0 8px rgba(255, 255, 255, 0.2)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  display: 'flex',
                  flexDirection: 'column-reverse',
                  overflow: 'hidden',
                  padding: '0 2px 2px 2px',
                  boxSizing: 'border-box'
                }}
              >
                {/* Specular vertical glossy highlight */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: '2px',
                    width: '4px',
                    height: '92%',
                    borderRadius: '2px',
                    background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0.15) 80%, transparent 100%)',
                    pointerEvents: 'none',
                    zIndex: 5
                  }}
                />

                {/* Right subtle reflection */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    right: '2px',
                    width: '2px',
                    height: '85%',
                    borderRadius: '2px',
                    background: 'linear-gradient(180deg, rgba(255, 255, 255, 0.5) 0%, rgba(255, 255, 255, 0.05) 80%, transparent 100%)',
                    pointerEvents: 'none',
                    zIndex: 5
                  }}
                />

                {/* Liquid Layers */}
                {tube.map((colorId, layerIdx) => {
                  const col = palette[colorId];
                  const isTop = layerIdx === tube.length - 1;
                  const isBottom = layerIdx === 0;

                  return (
                    <div
                      key={layerIdx}
                      style={{
                        width: '100%',
                        height: '38px',
                        background: col ? col.gradient : '#3b82f6',
                        position: 'relative',
                        borderRadius: isBottom && isTop ? '4px 4px 22px 22px' : isBottom ? '0 0 22px 22px' : isTop ? '4px 4px 0 0' : '0',
                        boxShadow: 'inset 0 2px 4px rgba(255, 255, 255, 0.35), inset 0 -2px 4px rgba(0, 0, 0, 0.2)',
                        transition: 'height 0.25s ease'
                      }}
                    >
                      {/* Top liquid meniscus highlight */}
                      {isTop && (
                        <div
                          style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            height: '3px',
                            borderRadius: '50%',
                            background: 'rgba(255, 255, 255, 0.65)',
                            boxShadow: '0 0 4px rgba(255, 255, 255, 0.9)'
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Win Modal Popup */}
      {won && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 17, 32, 0.8)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px'
          }}
        >
          <div
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '24px',
              padding: '32px 24px',
              maxWidth: '320px',
              width: '100%',
              textAlign: 'center',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5), 0 0 30px rgba(59,130,246,0.3)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '14px'
            }}
          >
            <div style={{ fontSize: '50px', lineHeight: 1 }}>🏆</div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: 'var(--ink-strong)' }}>Level {level} Solved!</div>
            <div style={{ fontSize: '13px', color: 'var(--ink-muted)', lineHeight: '1.5' }}>
              Awesome job! All water colors are perfectly sorted into their matching glass tubes.
            </div>

            <div style={{ display: 'flex', gap: '16px', margin: '6px 0' }}>
              <div style={{ background: 'var(--bg-secondary)', padding: '8px 18px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '18px', fontWeight: '900', color: 'var(--accent)' }}>{moves}</div>
                <div style={{ fontSize: '11px', color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Moves</div>
              </div>
              <div style={{ background: 'var(--bg-secondary)', padding: '8px 18px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: '18px', fontWeight: '900', color: '#10b981' }}>{level}</div>
                <div style={{ fontSize: '11px', color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Level</div>
              </div>
            </div>

            <button
              onClick={handleNextLevel}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                color: '#fff',
                border: 'none',
                padding: '14px 20px',
                borderRadius: '16px',
                fontSize: '15px',
                fontWeight: '800',
                cursor: 'pointer',
                boxShadow: '0 8px 20px rgba(59, 130, 246, 0.4)'
              }}
            >
              Next Level &rarr;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// SOLITAIRE MINI GAME (Solo + Invitable 1v1 Seeded Race)
// ═══════════════════════════════════════════════════════
export function SolitaireGame({ initialRoomCode = '' } = {}) {
  const SUITS = [
    { symbol: '♠', color: '#0f172a', isRed: false },
    { symbol: '♥', color: '#dc2626', isRed: true },
    { symbol: '♣', color: '#0f172a', isRed: false },
    { symbol: '♦', color: '#dc2626', isRed: true },
  ]
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

  const createDeal = () => {
    const deck = []
    for (let s = 0; s < 4; s++) {
      for (let r = 1; r <= 13; r++) {
        deck.push({ id: `${s}-${r}`, suit: s, rank: r, faceUp: false })
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    const tableau = Array.from({ length: 7 }, () => [])
    let cursor = 0
    for (let col = 0; col < 7; col++) {
      for (let row = 0; row <= col; row++) {
        const c = { ...deck[cursor++], faceUp: row === col }
        tableau[col].push(c)
      }
    }
    const stock = deck.slice(cursor).map(c => ({ ...c, faceUp: false }))
    return { tableau, stock, waste: [], foundations: [[], [], [], []], moves: 0 }
  }

  const [game, setGame] = React.useState(createDeal)
  const [history, setHistory] = React.useState([])
  const [selected, setSelected] = React.useState(null) // { zone: 'waste'|'tableau', col?, idx? }
  const [oppStats, setOppStats] = React.useState({ sorted: 0, moves: 0, won: false })

  const multi = useMultiplayerGame('solitaire', (action) => {
    if (action.type === 'sync_deal' && action.deal) {
      setGame(action.deal)
      setHistory([])
      setSelected(null)
      setOppStats({ sorted: 0, moves: 0, won: false })
    } else if (action.type === 'progress') {
      setOppStats({ sorted: action.sorted || 0, moves: action.moves || 0, won: Boolean(action.won) })
    } else if (action.type === 'reset' && action.deal) {
      setGame(action.deal)
      setHistory([])
      setSelected(null)
      setOppStats({ sorted: 0, moves: 0, won: false })
    }
  }, { gameSlug: 'solitaire', initialRoomCode })

  React.useEffect(() => {
    if (multi.mode === 'online' && multi.connected && multi.playersCount >= 2 && multi.playerNum === 1) {
      const fresh = createDeal()
      setGame(fresh)
      setHistory([])
      setSelected(null)
      setOppStats({ sorted: 0, moves: 0, won: false })
      multi.sendAction({ type: 'sync_deal', deal: fresh })
    }
  }, [multi.mode, multi.connected, multi.playersCount, multi.playerNum])

  const commitGameChange = (updater) => {
    setGame(prev => {
      const next = updater(prev)
      if (!next || next === prev) return prev
      setHistory(h => [...h.slice(-30), prev])
      if (multi.mode === 'online') {
        const sortedCount = next.foundations.reduce((acc, f) => acc + f.length, 0)
        multi.sendAction({ type: 'progress', sorted: sortedCount, moves: next.moves, won: sortedCount === 52 })
      }
      return next
    })
  }

  const handleUndo = () => {
    if (history.length === 0) return
    const prev = history[history.length - 1]
    setHistory(h => h.slice(0, -1))
    setGame(prev)
    setSelected(null)
    if (multi.mode === 'online') {
      const sortedCount = prev.foundations.reduce((acc, f) => acc + f.length, 0)
      multi.sendAction({ type: 'progress', sorted: sortedCount, moves: prev.moves, won: sortedCount === 52 })
    }
  }

  const startNewDeal = () => {
    const fresh = createDeal()
    setGame(fresh)
    setHistory([])
    setSelected(null)
    setOppStats({ sorted: 0, moves: 0, won: false })
    if (multi.mode === 'online') {
      multi.sendAction({ type: 'reset', deal: fresh })
    }
  }

  const drawFromStock = () => {
    setSelected(null)
    commitGameChange(prev => {
      if (prev.stock.length === 0) {
        if (prev.waste.length === 0) return prev
        return {
          ...prev,
          stock: prev.waste.slice().reverse().map(c => ({ ...c, faceUp: false })),
          waste: [],
          moves: prev.moves + 1
        }
      }
      const nextStock = prev.stock.slice()
      const top = { ...nextStock.pop(), faceUp: true }
      return { ...prev, stock: nextStock, waste: [...prev.waste, top], moves: prev.moves + 1 }
    })
  }

  const tryMoveToFoundation = (card, sourceZone, sourceCol, sourceIdx) => {
    const fIdx = card.suit
    const pile = game.foundations[fIdx]
    const expectedRank = pile.length + 1
    if (card.rank !== expectedRank) return false

    commitGameChange(prev => {
      const curPile = prev.foundations[fIdx]
      if (card.rank !== curPile.length + 1) return prev
      const nextFound = prev.foundations.map((f, idx) => idx === fIdx ? [...f, card] : f)
      const nextWaste = sourceZone === 'waste' ? prev.waste.slice(0, -1) : prev.waste
      const nextTab = prev.tableau.map((col, idx) => {
        if (sourceZone !== 'tableau' || idx !== sourceCol) return col
        const trimmed = col.slice(0, sourceIdx)
        if (trimmed.length > 0 && !trimmed[trimmed.length - 1].faceUp) {
          trimmed[trimmed.length - 1] = { ...trimmed[trimmed.length - 1], faceUp: true }
        }
        return trimmed
      })
      return { ...prev, foundations: nextFound, waste: nextWaste, tableau: nextTab, moves: prev.moves + 1 }
    })
    setSelected(null)
    return true
  }

  const handleAutoFinish = () => {
    commitGameChange(prev => {
      let cur = {
        ...prev,
        foundations: prev.foundations.map(f => [...f]),
        tableau: prev.tableau.map(c => [...c]),
        waste: [...prev.waste],
        stock: [...prev.stock]
      }
      let movedAny = true
      let extraMoves = 0
      while (movedAny) {
        movedAny = false
        if (cur.waste.length > 0) {
          const topW = cur.waste[cur.waste.length - 1]
          if (topW.rank === cur.foundations[topW.suit].length + 1) {
            cur.foundations[topW.suit].push(cur.waste.pop())
            movedAny = true
            extraMoves += 1
          }
        }
        for (let cIdx = 0; cIdx < 7; cIdx++) {
          const col = cur.tableau[cIdx]
          if (col.length === 0) continue
          const topC = col[col.length - 1]
          if (topC.faceUp && topC.rank === cur.foundations[topC.suit].length + 1) {
            cur.foundations[topC.suit].push(col.pop())
            if (col.length > 0 && !col[col.length - 1].faceUp) {
              col[col.length - 1] = { ...col[col.length - 1], faceUp: true }
            }
            movedAny = true
            extraMoves += 1
          }
        }
      }
      if (extraMoves === 0) return prev
      return { ...cur, moves: cur.moves + extraMoves }
    })
    setSelected(null)
  }

  const handleSelectOrMoveTableau = (targetCol, targetCardIdx) => {
    if (!selected) {
      const colCards = game.tableau[targetCol]
      if (!colCards || colCards.length === 0) return
      const idx = targetCardIdx ?? colCards.length - 1
      if (!colCards[idx].faceUp) return
      setSelected({ zone: 'tableau', col: targetCol, idx })
      return
    }

    if (selected.zone === 'tableau' && selected.col === targetCol) {
      const colCards = game.tableau[targetCol]
      if (selected.idx === colCards.length - 1) {
        if (tryMoveToFoundation(colCards[selected.idx], 'tableau', targetCol, selected.idx)) return
      }
      setSelected(null)
      return
    }

    let movingCards = []
    if (selected.zone === 'waste') {
      if (game.waste.length === 0) return
      movingCards = [game.waste[game.waste.length - 1]]
    } else {
      movingCards = game.tableau[selected.col].slice(selected.idx)
    }
    if (movingCards.length === 0) { setSelected(null); return }

    const lead = movingCards[0]
    const destCol = game.tableau[targetCol]
    const destTop = destCol[destCol.length - 1]

    const canPlace = !destTop
      ? lead.rank === 13
      : (destTop.faceUp && SUITS[lead.suit].isRed !== SUITS[destTop.suit].isRed && lead.rank === destTop.rank - 1)

    if (!canPlace) {
      if (destCol.length > 0 && destCol[targetCardIdx ?? destCol.length - 1]?.faceUp) {
        setSelected({ zone: 'tableau', col: targetCol, idx: targetCardIdx ?? destCol.length - 1 })
      } else {
        setSelected(null)
      }
      return
    }

    const selSnap = { ...selected }
    commitGameChange(prev => {
      const nextWaste = selSnap.zone === 'waste' ? prev.waste.slice(0, -1) : prev.waste
      const nextTab = prev.tableau.map((col, idx) => {
        if (selSnap.zone === 'tableau' && idx === selSnap.col) {
          const remain = col.slice(0, selSnap.idx)
          if (remain.length > 0 && !remain[remain.length - 1].faceUp) {
            remain[remain.length - 1] = { ...remain[remain.length - 1], faceUp: true }
          }
          return remain
        }
        if (idx === targetCol) {
          return [...col, ...movingCards]
        }
        return col
      })
      return { ...prev, waste: nextWaste, tableau: nextTab, moves: prev.moves + 1 }
    })
    setSelected(null)
  }

  const totalFoundation = game.foundations.reduce((acc, f) => acc + f.length, 0)
  const won = totalFoundation === 52
  const allTableauFaceUp = game.stock.length === 0 && game.waste.length === 0 && game.tableau.every(col => col.every(c => c.faceUp))
  const selectedCard = selected
    ? (selected.zone === 'waste'
        ? game.waste[game.waste.length - 1]
        : game.tableau[selected.col]?.[selected.idx])
    : null

  return (
    <MultiplayerMenu title="♠️ Solitaire" soloLabel="🃏 Play Solo" friendLabel="🌐 Challenge a Friend (Invite)" multi={multi}>
      <div style={{ width: '100%', maxWidth: '370px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {multi.mode === 'online' && (
          <div style={{ background: 'linear-gradient(135deg, #0b1120, #172554)', color: '#fff', borderRadius: '14px', padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', fontWeight: '800' }}>
            <span>You: {totalFoundation}/52 ({game.moves}m)</span>
            <span>Friend: {oppStats.sorted}/52 ({oppStats.moves}m)</span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--ink-strong)' }}>
            Moves: {game.moves} • {totalFoundation}/52
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            {allTableauFaceUp && !won && (
              <button
                type="button"
                onClick={handleAutoFinish}
                style={{ padding: '6px 10px', borderRadius: '999px', background: '#16a34a', color: '#fff', border: 'none', fontSize: '11.5px', fontWeight: '800', cursor: 'pointer' }}
              >
                ⚡ Auto-Finish
              </button>
            )}
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              style={{ padding: '6px 10px', borderRadius: '999px', background: 'var(--bg-card)', color: 'var(--ink-strong)', border: '1px solid var(--border)', fontSize: '11.5px', fontWeight: '700', cursor: history.length === 0 ? 'not-allowed' : 'pointer', opacity: history.length === 0 ? 0.45 : 1 }}
            >
              ↩ Undo
            </button>
            <button
              type="button"
              onClick={startNewDeal}
              style={{ padding: '6px 11px', borderRadius: '999px', background: '#172554', color: '#fff', border: 'none', fontSize: '11.5px', fontWeight: '700', cursor: 'pointer' }}
            >
              ↻ New Deal
            </button>
          </div>
        </div>
        {selectedCard && (
          <div style={{ fontSize: '11.5px', fontWeight: '700', color: '#1d4ed8', background: 'rgba(37,99,235,0.08)', padding: '6px 10px', borderRadius: '8px', textAlign: 'center' }}>
            Selected: {RANKS[selectedCard.rank - 1]}{SUITS[selectedCard.suit].symbol} — tap destination column or tap again for Foundation
          </div>
        )}

        {/* Top Row: Stock, Waste & 4 Foundations */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' }}>
          {/* Stock */}
          <button
            type="button"
            onClick={drawFromStock}
            style={{
              height: '58px',
              borderRadius: '8px',
              border: '1.5px solid #334155',
              background: game.stock.length > 0 ? 'linear-gradient(135deg, #0b1120, #1e3a8a)' : 'var(--bg-card)',
              color: game.stock.length > 0 ? '#fff' : 'var(--ink-muted)',
              fontSize: '14px',
              fontWeight: '800',
              cursor: 'pointer'
            }}
          >
            {game.stock.length > 0 ? `🂠 ${game.stock.length}` : '↻'}
          </button>

          {/* Waste */}
          {(() => {
            const topWaste = game.waste[game.waste.length - 1]
            const isSel = selected?.zone === 'waste'
            return (
              <button
                type="button"
                onClick={() => {
                  if (!topWaste) return
                  if (isSel) {
                    if (tryMoveToFoundation(topWaste, 'waste')) return
                    setSelected(null)
                  } else {
                    setSelected({ zone: 'waste' })
                  }
                }}
                style={{
                  height: '58px',
                  borderRadius: '8px',
                  border: isSel ? '2.5px solid #2563eb' : '1px solid #cbd5e1',
                  background: topWaste ? '#fff' : 'var(--bg-card)',
                  color: topWaste ? SUITS[topWaste.suit].color : '#94a3b8',
                  fontWeight: '900',
                  fontSize: '13px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: topWaste ? 'pointer' : 'default'
                }}
              >
                {topWaste ? (
                  <>
                    <span>{RANKS[topWaste.rank - 1]}</span>
                    <span>{SUITS[topWaste.suit].symbol}</span>
                  </>
                ) : '—'}
              </button>
            )
          })()}

          <div />

          {/* Foundations */}
          {game.foundations.map((pile, sIdx) => {
            const top = pile[pile.length - 1]
            return (
              <button
                key={sIdx}
                type="button"
                onClick={() => {
                  if (!selected) return
                  if (selected.zone === 'waste' && game.waste.length > 0) {
                    tryMoveToFoundation(game.waste[game.waste.length - 1], 'waste')
                  } else if (selected.zone === 'tableau') {
                    const colCards = game.tableau[selected.col]
                    if (selected.idx === colCards.length - 1) {
                      tryMoveToFoundation(colCards[selected.idx], 'tableau', selected.col, selected.idx)
                    }
                  }
                }}
                style={{
                  height: '58px',
                  borderRadius: '8px',
                  border: '1.5px dashed #94a3b8',
                  background: top ? '#fff' : 'rgba(255,255,255,0.4)',
                  color: SUITS[sIdx].color,
                  fontWeight: '900',
                  fontSize: '13px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                {top ? `${RANKS[top.rank - 1]}${SUITS[top.suit].symbol}` : SUITS[sIdx].symbol}
              </button>
            )
          })}
        </div>

        {/* Tableau 7 Columns */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px', minHeight: '250px', alignItems: 'start' }}>
          {game.tableau.map((col, colIdx) => (
            <div
              key={colIdx}
              onClick={() => { if (col.length === 0) handleSelectOrMoveTableau(colIdx, 0) }}
              style={{
                minHeight: '180px',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: '8px',
                border: col.length === 0 ? '1px dashed rgba(148,163,184,0.5)' : 'none'
              }}
            >
              {col.map((card, rowIdx) => {
                const isSel = selected?.zone === 'tableau' && selected.col === colIdx && rowIdx >= selected.idx
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleSelectOrMoveTableau(colIdx, rowIdx)
                    }}
                    style={{
                      height: card.faceUp ? '44px' : '16px',
                      marginTop: rowIdx === 0 ? 0 : (col[rowIdx - 1].faceUp ? '-22px' : '-4px'),
                      borderRadius: '6px',
                      border: isSel ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: card.faceUp ? '#ffffff' : 'linear-gradient(135deg, #172554, #0f172a)',
                      color: card.faceUp ? SUITS[card.suit].color : '#fff',
                      fontSize: '11.5px',
                      fontWeight: '900',
                      padding: '2px',
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'center',
                      cursor: card.faceUp ? 'pointer' : 'default',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.12)',
                      position: 'relative',
                      zIndex: rowIdx + 1
                    }}
                  >
                    {card.faceUp ? `${RANKS[card.rank - 1]}${SUITS[card.suit].symbol}` : ''}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        {(won || oppStats.won) && (
          <div style={{ padding: '16px', borderRadius: '16px', background: won ? '#dcfce7' : '#fee2e2', color: won ? '#15803d' : '#b91c1c', fontWeight: '800', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              {won
                ? `🎉 You Won Solitaire in ${game.moves} moves!`
                : `😞 Friend finished 52/52 in ${oppStats.moves} moves!`}
            </div>
            <button type="button" onClick={startNewDeal} style={{ padding: '10px 18px', borderRadius: '999px', background: '#172554', color: '#fff', border: 'none', fontWeight: '800', cursor: 'pointer' }}>
              Play Again
            </button>
          </div>
        )}
      </div>
    </MultiplayerMenu>
  )
}

// ═══════════════════════════════════════════════════════
// LUDO MINI GAME (Play vs Bot OR Invitable Play vs Friend)
// ═══════════════════════════════════════════════════════
export function LudoGame({ initialRoomCode = '' } = {}) {
  const TRACK = [
    [0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[8,0],
    [8,1],[8,2],[8,3],[8,4],[8,5],[8,6],[8,7],[8,8],
    [7,8],[6,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],
    [0,7],[0,6],[0,5],[0,4],[0,3],[0,2],[0,1],
  ]
  const TRACK_LEN = TRACK.length // 32 cells
  const SAFE_INDICES = new Set([0, 8, 16, 24])
  const DICE_GLYPHS = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅']

  const [tokens, setTokens] = React.useState([
    [0, -1, -1, -1], // P1 Red
    [0, -1, -1, -1], // P2 Yellow / Bot
  ])
  const [turn, setTurn] = React.useState(0)
  const [dice, setDice] = React.useState(null)
  const [rolled, setRolled] = React.useState(false)
  const [statusMsg, setStatusMsg] = React.useState('Tap Roll Dice to start!')
  const [winner, setWinner] = React.useState(null)
  const skipTimerRef = React.useRef(null)

  const multi = useMultiplayerGame('ludo', (action) => {
    if (action.type === 'move') {
      setTokens(action.nextTokens)
      setTurn(action.nextTurn)
      setDice(action.rollVal)
      setRolled(false)
      setWinner(action.winner || null)
      setStatusMsg(action.statusMsg || 'Your turn!')
    } else if (action.type === 'skip') {
      setDice(action.dice)
      setTurn(action.nextTurn)
      setRolled(false)
      setStatusMsg(action.statusMsg || 'Opponent skipped — Your turn!')
    } else if (action.type === 'reset') {
      localReset()
    }
  }, { gameSlug: 'ludo', initialRoomCode })

  const isOnline = multi.mode === 'online'
  const myIdx = isOnline ? (multi.playerNum === 2 ? 1 : 0) : 0
  const PLAYERS = [
    { name: isOnline ? (myIdx === 0 ? 'You (P1)' : 'Friend (P1)') : 'You', color: '#ef4444', startIdx: 0, homeEmoji: '🔴' },
    { name: isOnline ? (myIdx === 1 ? 'You (P2)' : 'Friend (P2)') : 'Caseily Bot', color: '#eab308', startIdx: 16, homeEmoji: '🟡' },
  ]

  React.useEffect(() => {
    return () => {
      if (skipTimerRef.current) clearTimeout(skipTimerRef.current)
    }
  }, [])

  React.useEffect(() => {
    if (isOnline && multi.connected && multi.playersCount === 2 && multi.playerNum === 1) {
      localReset()
      multi.sendAction({ type: 'reset' })
    }
  }, [isOnline, multi.connected, multi.playersCount, multi.playerNum])

  const getBoardCell = (playerIdx, prog) => {
    if (prog < 0 || prog >= TRACK_LEN) return null
    return (PLAYERS[playerIdx].startIdx + prog) % TRACK_LEN
  }

  const getValidTokenIndices = (pIdx, rollVal, curTokens) => {
    return curTokens[pIdx]
      .map((prog, tIdx) => {
        if (prog === TRACK_LEN) return -1
        if (prog === -1) return rollVal === 6 ? tIdx : -1
        if (prog + rollVal <= TRACK_LEN) return tIdx
        return -1
      })
      .filter(i => i !== -1)
  }

  const executeTokenMove = (pIdx, tIdx, rollVal, baseTokens = tokens) => {
    const curProg = baseTokens[pIdx][tIdx]
    const nextProg = curProg === -1 ? 0 : curProg + rollVal
    const nextTokens = baseTokens.map((arr, i) => i === pIdx ? arr.map((v, j) => j === tIdx ? nextProg : v) : arr.slice())

    let bonusTurn = rollVal === 6 || nextProg === TRACK_LEN
    let info = `${PLAYERS[pIdx].name} moved token #${tIdx + 1}`

    if (nextProg < TRACK_LEN) {
      const landedCell = getBoardCell(pIdx, nextProg)
      if (!SAFE_INDICES.has(landedCell)) {
        const opp = 1 - pIdx
        nextTokens[opp] = nextTokens[opp].map(oppProg => {
          if (oppProg >= 0 && oppProg < TRACK_LEN && getBoardCell(opp, oppProg) === landedCell) {
            bonusTurn = true
            info = `💥 ${PLAYERS[pIdx].name} captured ${PLAYERS[opp].name}! Extra roll!`
            return -1
          }
          return oppProg
        })
      }
    } else if (nextProg === TRACK_LEN) {
      info = `🏁 ${PLAYERS[pIdx].name}'s token reached Home!`
    }

    setTokens(nextTokens)

    const hasWon = nextTokens[pIdx].every(p => p === TRACK_LEN)
    if (hasWon) {
      const winName = PLAYERS[pIdx].name
      const msg = `🏆 ${winName} wins Ludo!`
      setWinner(winName)
      setStatusMsg(msg)
      setRolled(false)
      setDice(rollVal)
      if (isOnline && pIdx === myIdx) {
        multi.sendAction({ type: 'move', nextTokens, nextTurn: pIdx, rollVal, winner: winName, statusMsg: msg })
      }
      return
    }

    const nextTurn = bonusTurn ? pIdx : 1 - pIdx
    const msg = bonusTurn ? `${info} Roll again!` : `${info} — ${PLAYERS[nextTurn].name}'s turn`
    setTurn(nextTurn)
    setRolled(false)
    setDice(rollVal)
    setStatusMsg(msg)
    if (isOnline && pIdx === myIdx) {
      multi.sendAction({ type: 'move', nextTokens, nextTurn, rollVal, winner: null, statusMsg: msg })
    }
  }

  const handleRoll = () => {
    if (winner || rolled || turn !== myIdx) return
    const val = Math.floor(Math.random() * 6) + 1
    setDice(val)
    const valid = getValidTokenIndices(myIdx, val, tokens)
    if (valid.length === 0) {
      const nextTurn = 1 - myIdx
      const skipText = `Rolled ${val} — no valid moves. ${PLAYERS[nextTurn].name}'s turn!`
      setRolled(true)
      setStatusMsg(skipText)
      if (skipTimerRef.current) clearTimeout(skipTimerRef.current)
      skipTimerRef.current = setTimeout(() => {
        setTurn(nextTurn)
        setRolled(false)
        if (isOnline) {
          multi.sendAction({ type: 'skip', dice: val, nextTurn, statusMsg: `${PLAYERS[myIdx].name} rolled ${val} (skipped) — ${PLAYERS[nextTurn].name}'s turn!` })
        }
      }, 650)
      return
    }
    if (valid.length === 1) {
      executeTokenMove(myIdx, valid[0], val)
      return
    }
    setRolled(true)
    setStatusMsg(`Rolled ${val}! Tap a glowing ${myIdx === 0 ? 'red' : 'yellow'} token to move`)
  }

  // Bot turn automation in solo mode only
  React.useEffect(() => {
    if (isOnline || winner || turn !== 1) return
    const t = setTimeout(() => {
      const val = Math.floor(Math.random() * 6) + 1
      setDice(val)
      const valid = getValidTokenIndices(1, val, tokens)
      if (valid.length === 0) {
        setStatusMsg(`Bot rolled ${val} (skipped) — Your turn!`)
        setTurn(0)
        setRolled(false)
        return
      }
      let pick = valid[0]
      for (const ti of valid) {
        const nextP = tokens[1][ti] === -1 ? 0 : tokens[1][ti] + val
        if (nextP === TRACK_LEN) { pick = ti; break }
        const cell = getBoardCell(1, nextP)
        if (!SAFE_INDICES.has(cell) && tokens[0].some(op => op >= 0 && op < TRACK_LEN && getBoardCell(0, op) === cell)) {
          pick = ti; break
        }
      }
      executeTokenMove(1, pick, val, tokens)
    }, 650)
    return () => clearTimeout(t)
  }, [isOnline, turn, winner, tokens])

  const localReset = () => {
    if (skipTimerRef.current) clearTimeout(skipTimerRef.current)
    setTokens([[0, -1, -1, -1], [0, -1, -1, -1]])
    setTurn(0)
    setDice(null)
    setRolled(false)
    setWinner(null)
    setStatusMsg('Tap Roll Dice to start!')
  }

  const resetLudo = () => {
    localReset()
    if (isOnline) multi.sendAction({ type: 'reset' })
  }

  const RED_BASE_SLOTS = [[1, 1], [3, 1], [1, 3], [3, 3]]
  const BOT_BASE_SLOTS = [[5, 5], [7, 5], [5, 7], [7, 7]]
  const validPlayerMoves = turn === myIdx && rolled && dice ? new Set(getValidTokenIndices(myIdx, dice, tokens)) : new Set()

  return (
    <MultiplayerMenu title="🎲 Ludo" soloLabel="🤖 Play vs Bot" friendLabel="🌐 Play vs Friend (Invite)" multi={multi}>
      <div style={{ width: '100%', maxWidth: '340px', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center' }}>
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', fontWeight: '800', color: 'var(--ink-strong)' }}>
          <span style={{ color: turn === 0 ? '#ef4444' : 'var(--ink-strong)' }}>🔴 {PLAYERS[0].name}: {tokens[0].filter(p => p === TRACK_LEN).length}/4</span>
          <span style={{ color: turn === 1 ? '#ca8a04' : 'var(--ink-strong)' }}>🟡 {PLAYERS[1].name}: {tokens[1].filter(p => p === TRACK_LEN).length}/4</span>
          <button type="button" onClick={resetLudo} style={{ padding: '5px 10px', borderRadius: '999px', background: '#172554', color: '#fff', border: 'none', fontSize: '11.5px', fontWeight: '700', cursor: 'pointer' }}>Reset</button>
        </div>

        {/* 9x9 Visual Ludo Grid */}
        <div style={{
          width: '100%',
          aspectRatio: '1/1',
          display: 'grid',
          gridTemplateColumns: 'repeat(9, 1fr)',
          gridTemplateRows: 'repeat(9, 1fr)',
          gap: '2px',
          padding: '6px',
          borderRadius: '18px',
          background: '#0f172a',
          border: '2px solid #1e3a8a',
          boxSizing: 'border-box'
        }}>
          {Array.from({ length: 81 }, (_, flat) => {
            const x = flat % 9
            const y = Math.floor(flat / 9)
            const trackIdx = TRACK.findIndex(([tx, ty]) => tx === x && ty === y)
            const isCenter = x === 4 && y === 4
            const isRedHomeBox = x >= 1 && x <= 3 && y >= 1 && y <= 3
            const isBotHomeBox = x >= 5 && x <= 7 && y >= 5 && y <= 7
            const redBaseIdx = RED_BASE_SLOTS.findIndex(([bx, by]) => bx === x && by === y)
            const botBaseIdx = BOT_BASE_SLOTS.findIndex(([bx, by]) => bx === x && by === y)
            const hasRedBaseToken = redBaseIdx !== -1 && tokens[0][redBaseIdx] === -1
            const hasBotBaseToken = botBaseIdx !== -1 && tokens[1][botBaseIdx] === -1
            const canReleaseRedBase = hasRedBaseToken && myIdx === 0 && validPlayerMoves.has(redBaseIdx)
            const canReleaseBotBase = hasBotBaseToken && myIdx === 1 && validPlayerMoves.has(botBaseIdx)

            const tokensHere = []
            if (trackIdx !== -1) {
              PLAYERS.forEach((_, pIdx) => {
                tokens[pIdx].forEach((prog, tIdx) => {
                  if (prog >= 0 && prog < TRACK_LEN && getBoardCell(pIdx, prog) === trackIdx) {
                    tokensHere.push({ pIdx, tIdx })
                  }
                })
              })
            }

            return (
              <div
                key={flat}
                style={{
                  borderRadius: '5px',
                  background: isCenter
                    ? 'linear-gradient(135deg, #ef4444 0%, #eab308 100%)'
                    : trackIdx === 0
                      ? 'rgba(239,68,68,0.35)'
                      : trackIdx === 16
                        ? 'rgba(234,179,8,0.35)'
                        : trackIdx !== -1
                          ? (SAFE_INDICES.has(trackIdx) ? 'rgba(59,130,246,0.3)' : 'rgba(255,255,255,0.12)')
                          : isRedHomeBox
                            ? 'rgba(239,68,68,0.18)'
                            : isBotHomeBox
                              ? 'rgba(234,179,8,0.18)'
                              : 'rgba(15,23,42,0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  position: 'relative',
                  flexWrap: 'wrap'
                }}
              >
                {isCenter && <span style={{ fontSize: '14px' }}>🏁</span>}
                {SAFE_INDICES.has(trackIdx) && tokensHere.length === 0 && <span style={{ fontSize: '9px', opacity: 0.75, color: '#fff' }}>★</span>}
                {hasRedBaseToken && (
                  <button
                    type="button"
                    disabled={!canReleaseRedBase}
                    onClick={() => canReleaseRedBase && executeTokenMove(0, redBaseIdx, dice)}
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      background: '#ef4444',
                      border: canReleaseRedBase ? '2.5px solid #ffffff' : '1.5px solid rgba(255,255,255,0.8)',
                      boxShadow: canReleaseRedBase ? '0 0 8px #ffffff' : 'none',
                      padding: 0,
                      cursor: canReleaseRedBase ? 'pointer' : 'default'
                    }}
                  />
                )}
                {hasBotBaseToken && (
                  <button
                    type="button"
                    disabled={!canReleaseBotBase}
                    onClick={() => canReleaseBotBase && executeTokenMove(1, botBaseIdx, dice)}
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      background: '#eab308',
                      border: canReleaseBotBase ? '2.5px solid #ffffff' : '1.5px solid rgba(255,255,255,0.8)',
                      boxShadow: canReleaseBotBase ? '0 0 8px #ffffff' : 'none',
                      padding: 0,
                      cursor: canReleaseBotBase ? 'pointer' : 'default'
                    }}
                  />
                )}
                {tokensHere.map(({ pIdx, tIdx }) => {
                  const canTap = pIdx === myIdx && validPlayerMoves.has(tIdx)
                  return (
                    <button
                      key={`${pIdx}-${tIdx}`}
                      type="button"
                      disabled={!canTap}
                      onClick={() => canTap && executeTokenMove(myIdx, tIdx, dice)}
                      style={{
                        width: tokensHere.length > 1 ? '11px' : '18px',
                        height: tokensHere.length > 1 ? '11px' : '18px',
                        borderRadius: '50%',
                        background: PLAYERS[pIdx].color,
                        border: canTap ? '2.5px solid #ffffff' : '1.5px solid rgba(255,255,255,0.85)',
                        boxShadow: canTap ? '0 0 8px #ffffff' : 'none',
                        padding: 0,
                        cursor: canTap ? 'pointer' : 'default'
                      }}
                    />
                  )
                })}
              </div>
            )
          })}
        </div>

        {/* Base Tokens & Dice Controls */}
        <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', background: 'var(--bg-card)', padding: '12px', borderRadius: '16px', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            <span style={{ fontSize: '11.5px', fontWeight: '800', color: 'var(--ink-muted)' }}>Base:</span>
            {tokens[myIdx].map((prog, tIdx) => {
              if (prog !== -1) return null
              const canRelease = validPlayerMoves.has(tIdx)
              return (
                <button
                  key={tIdx}
                  type="button"
                  disabled={!canRelease}
                  onClick={() => canRelease && executeTokenMove(myIdx, tIdx, dice)}
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: PLAYERS[myIdx].color,
                    color: '#fff',
                    border: canRelease ? '2.5px solid #0f172a' : '1px solid #fff',
                    boxShadow: canRelease ? '0 0 8px rgba(239,68,68,0.8)' : 'none',
                    fontSize: '10px',
                    fontWeight: '900',
                    cursor: canRelease ? 'pointer' : 'default'
                  }}
                >
                  {tIdx + 1}
                </button>
              )
            })}
            {tokens[myIdx].every(p => p !== -1) && <span style={{ fontSize: '11.5px', color: 'var(--ink-faint)' }}>All active</span>}
          </div>

          <button
            type="button"
            disabled={turn !== myIdx || rolled || !!winner}
            onClick={handleRoll}
            style={{
              padding: '10px 18px',
              borderRadius: '999px',
              background: turn === myIdx && !rolled && !winner ? 'linear-gradient(135deg, #0b1120, #1e3a8a)' : '#cbd5e1',
              color: '#fff',
              border: 'none',
              fontWeight: '800',
              fontSize: '13.5px',
              cursor: turn === myIdx && !rolled && !winner ? 'pointer' : 'not-allowed',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <span style={{ fontSize: '16px' }}>{dice ? DICE_GLYPHS[dice] : '🎲'}</span>
            <span>{winner ? 'Game Over' : turn !== myIdx ? `${PLAYERS[turn].name} (${dice ?? '…'})` : rolled ? `Pick Token (${dice})` : 'Roll Dice'}</span>
          </button>
        </div>

        <div style={{ fontSize: '12.5px', fontWeight: '700', color: 'var(--ink-strong)', textAlign: 'center' }}>
          {statusMsg}
        </div>

        {winner && (
          <button
            type="button"
            onClick={resetLudo}
            style={{ width: '100%', padding: '11px', borderRadius: '999px', background: '#16a34a', color: '#fff', border: 'none', fontWeight: '800', cursor: 'pointer', fontSize: '13.5px' }}
          >
            🔄 Play Again
          </button>
        )}
      </div>
    </MultiplayerMenu>
  )
}


