import { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react'
import { createPortal } from 'react-dom'
import './App.css'
import { useTilt } from './useTilt'
import { TiltCard } from './TiltCard'
import TicTacToe from './TicTacToe'

const TicTacToeGame = lazy(() => import('./InsiderGames').then(m => ({ default: m.TicTacToeGame })))
const ConnectFourGame = lazy(() => import('./InsiderGames').then(m => ({ default: m.ConnectFourGame })))
const MemoryMatchGame = lazy(() => import('./InsiderGames').then(m => ({ default: m.MemoryMatchGame })))
const WaterSortGame = lazy(() => import('./InsiderGames').then(m => ({ default: m.WaterSortGame })))
const SolitaireGame = lazy(() => import('./InsiderGames').then(m => ({ default: m.SolitaireGame })))
const LudoGame = lazy(() => import('./InsiderGames').then(m => ({ default: m.LudoGame })))

const PROFILE_EMOJIS = ['😎', '🔥', '🚀', '💜', '🎮', '👑', '⚡', '🌟', '🦊', '🐼', '🎧', '📱']

function getEmbeddableScreeningVideo(rawUrl, startSeconds = 0) {
  if (!rawUrl || typeof rawUrl !== 'string') return { kind: 'none', src: '' }
  const url = rawUrl.trim()
  const sec = Math.max(0, Math.floor(Number(startSeconds) || 0))
  try {
    const u = new URL(url)
    const host = u.hostname.replace(/^www\./, '')
    if (host === 'youtu.be') {
      const id = u.pathname.slice(1).split('/')[0]
      if (id) return { kind: 'iframe', src: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0${sec > 0 ? `&start=${sec}` : ''}` }
    }
    if (host.includes('youtube.com')) {
      const vParam = u.searchParams.get('v')
      if (vParam) return { kind: 'iframe', src: `https://www.youtube.com/embed/${vParam}?autoplay=1&rel=0${sec > 0 ? `&start=${sec}` : ''}` }
      const parts = u.pathname.split('/').filter(Boolean)
      if ((parts[0] === 'shorts' || parts[0] === 'live' || parts[0] === 'embed') && parts[1]) {
        return { kind: 'iframe', src: `https://www.youtube.com/embed/${parts[1]}?autoplay=1&rel=0${sec > 0 ? `&start=${sec}` : ''}` }
      }
    }
    if (host.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean).pop()
      if (id && /^\d+$/.test(id)) return { kind: 'iframe', src: `https://player.vimeo.com/video/${id}?autoplay=1${sec > 0 ? `#t=${sec}s` : ''}` }
    }
    if (host.includes('drive.google.com')) {
      const m = url.match(/\/d\/([a-zA-Z0-9_-]+)/)
      if (m?.[1]) return { kind: 'iframe', src: `https://drive.google.com/file/d/${m[1]}/preview` }
    }
  } catch {}
  if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(url)) {
    return { kind: 'video', src: url }
  }
  return { kind: 'external', src: url }
}

function toLocalDateKey(dateVal) {
  const d = new Date(dateVal)
  if (Number.isNaN(d.getTime())) return null
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function computeDailyPostingStreak(posts, user) {
  if (!user || !Array.isArray(posts)) return { streak: 0, postedToday: false, userPostsCount: 0 }
  const targetName = (user.name || '').trim().toLowerCase()
  const targetHandle = (user.username || '').trim().toLowerCase()
  const mine = posts.filter(p => {
    const a = (p?.author || '').trim().toLowerCase()
    return a && (a === targetName || (targetHandle && a === targetHandle))
  })
  const dayKeys = new Set(mine.map(p => toLocalDateKey(p.created_at)).filter(Boolean))
  const todayKey = toLocalDateKey(new Date())
  const postedToday = Boolean(todayKey && dayKeys.has(todayKey))
  if (dayKeys.size === 0) return { streak: 0, postedToday: false, userPostsCount: mine.length }

  const cursor = new Date()
  if (!postedToday) cursor.setDate(cursor.getDate() - 1)

  let streak = 0
  while (true) {
    const key = toLocalDateKey(cursor)
    if (!key || !dayKeys.has(key)) break
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return { streak, postedToday, userPostsCount: mine.length }
}

function formatDurationMMSS(totalSec) {
  const s = Math.max(0, Math.floor(totalSec || 0))
  const hrs = Math.floor(s / 3600)
  const mins = Math.floor((s % 3600) / 60)
  const secs = s % 60
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
import ReelsPage from './ReelsPage'
import CommunityWall from './components/CommunityWall'
import OptimizedImage from './components/OptimizedImage'
import imageCompression from 'browser-image-compression'
import { uploadReelVideo } from './utils/videoUpload'
import {
  DIWALI_THEME,
  DIWALI_CONFIG,
  DiwaliHeaderDecoration
} from './components/diwali'
// ─── DATA ───────────────────────────────────────────────────────────────
const FALLBACK_REVIEWS = [
  { name: "Renu Thakkar", time: "2 hours ago", text: "We plugged Caseily tracking into our Shopify store and \"where is my order?\" tickets dropped by 60% in the first month. Customers love the live status page.", likes: 245, comments: 18 },
  { name: "Arjun Mehta", time: "5 hours ago", text: "Handling 3,000+ AWBs daily across Delhivery and BlueDart — Caseily normalises all the scan events into one clean timeline. Our ops dashboard finally makes sense.", likes: 189, comments: 12 },
  { name: "Priya Sharma", time: "1 day ago", text: "Our customers used to call us every day asking about their orders. Now they just check the tracking page. Onboarding was seamless — took less than an afternoon.", likes: 312, comments: 45 },
  { name: "Vikram Singh", time: "3 days ago", text: "The API is incredibly stable and the webhook responses are near-instant. We have integrated it across our entire custom ERP with zero downtime.", likes: 410, comments: 55 },
  { name: "Neha Patel", time: "3 days ago", text: "What used to take 3 support agents to track down missing parcels now takes seconds. The unified tracking interface is a game-changer for our B2B ops.", likes: 231, comments: 14 },
  { name: "Sneha R.", time: "2 days ago", text: "Got my phone case delivered in 3 days! The tracking page showed every step — from warehouse to my doorstep. So much better than checking the courier's janky site.", likes: 120, comments: 8 },
  { name: "Karthik V.", time: "4 days ago", text: "Love how I can see the exact location of my package. Got a notification when it was out for delivery. The case itself is gorgeous too — perfect fit on my iPhone.", likes: 145, comments: 9 },
  { name: "Anjali P.", time: "4 days ago", text: "Ordered a custom case and was anxious about delivery time. The live tracker calmed my nerves — I could see it moving across the country. Great experience overall!", likes: 188, comments: 22 },
  { name: "Rohit K.", time: "5 days ago", text: "The timeline was spot on. I knew exactly when to be home to receive my parcel. No more waiting around all day guessing when the delivery guy will show up.", likes: 95, comments: 4 },
  { name: "Meera M.", time: "5 days ago", text: "Usually I have to copy-paste tracking numbers across 3 different sites. This is so much easier. Just enter the number and boom, the whole history is right there.", likes: 304, comments: 31 },
  { name: "Rahul S.", time: "6 days ago", text: "Fast updates! The moment my package was out for delivery, the status changed. Really reassuring when you're ordering expensive items.", likes: 211, comments: 19 }
];

const FALLBACK_REELS = [
  { id: 'h1', videoSrc: '/promo1.mp4', text: 'My top 5 colors!' },
  { id: 'h2', videoSrc: '/promo2.mp4', text: 'How I use it...' },
  { id: 'h3', videoSrc: '/promo3.mp4', text: 'Creator collab BTS' },
  { id: 'h4', videoSrc: '/promo4.mp4', text: 'Get ready with Caseily' },
  { id: 'h5', videoSrc: '/promo1.mp4', text: 'Behind the scenes' },
  { id: 'h6', videoSrc: '/promo2.mp4', text: 'Day in the life' }
];

const BLOGS = [
  { category: 'Tips', title: 'How we built real-time tracking for 10+ carriers', color: '#d9a05b' },
  { category: 'Guide', title: '5 tips to reduce "Where is my order?" support tickets', color: '#4a5556' },
  { category: 'Case study', title: 'How StyleCraft cut support costs by 60%', color: '#889f97' },
  { category: 'Updates', title: 'Introducing auto-notifications for delivery exceptions', color: '#ebdcd7' },
]

const FAQS = [
  { q: 'How does live tracking actually work?', a: "Caseily connects to carrier scan feeds through Ship24's API and normalises every event — pickup, hub scan, customs, out for delivery — into one clean timeline, updated as soon as the carrier reports it." },
  { q: 'Which carriers are supported?', a: 'We support 1,000+ carriers worldwide including Delhivery, BlueDart, DTDC, Ekart, Xpressbees, India Post, FedEx, DHL, UPS, and many more. Select your courier from the dropdown for best results.' },
  { q: 'Do you offer an API for businesses?', a: 'Yes! Our tracking API lets you embed real-time tracking into your own website or app. Contact us on WhatsApp for API access and integration support.' },
  { q: 'What if my package shows no updates?', a: 'Some carriers take a few hours to report the first scan. Try selecting your courier from the dropdown and refreshing. If it still shows no data, the carrier may not have scanned the package yet.' },
  { q: 'Is there a cost for shoppers?', a: 'No — tracking your order on Caseily is completely free for shoppers. Just enter your tracking number and go.' },
  { q: 'How can I get notified about my delivery?', a: 'Join our WhatsApp community to get delivery tips and support. We are working on automatic delivery notifications — stay tuned!' },
]

const HIGHLIGHTS = [
  {
    id: 'reviews',
    label: 'Reviews',
    cover: '/highlights/cover_reviews.jpg',
    stories: [
      '/highlights/review1.png',
      '/highlights/review2.png',
      '/highlights/review3.png',
      '/highlights/review4.png',
      '/highlights/review5.png',
    ],
  },
  {
    id: 'happy_customers',
    label: 'Caseily Insider',
    cover: '/happy_customers/img1.png',
    stories: [
      '/happy_customers/img1.png',
      '/happy_customers/img2.jpg',
      '/happy_customers/img3.jpg',
      '/happy_customers/img4.jpg',
    ],
  },
  {
    id: 'our_products',
    label: 'Our Products',
    cover: '/our_products/img1.png',
    stories: [
      '/our_products/img1.png',
      '/our_products/img2.png',
      '/our_products/img3.png',
      '/our_products/img4.png',
    ],
  },
  {
    id: 'about_us',
    label: 'About Us',
    emoji: '🤝',
    stories: ['/og-image.png'],
  },
  {
    id: 'our_vision',
    label: 'Our Vision',
    emoji: '👁️',
    stories: ['/og-image.png'],
  },
  {
    id: 'brands_we_deal',
    label: 'Brands We Deal',
    emoji: '📱',
    stories: ['/og-image.png'],
  },
  {
    id: 'knowledge',
    label: 'Knowledge',
    emoji: '🧠',
    stories: ['/og-image.png'],
  },
]

// ─── HELPERS ────────────────────────────────────────────────────────────
function isoToFlag(iso) {
  if (!iso || iso.length !== 2) return '📦'
  const codePoints = [...iso.toUpperCase()].map(c => 0x1F1E6 + c.charCodeAt(0) - 65)
  return String.fromCodePoint(...codePoints)
}

function Stars({ count }) {
  return (
    <div className="review-stars">
      {[1,2,3,4,5].map(i => (
        <span key={i}>{i <= count ? '★' : '☆'}</span>
      ))}
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════
// Resolve static public paths, remote S3/Cloudinary URLs, and GridFS /uploads filenames
function resolveStoryMedia(src) {
  if (!src) return ''
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:') || src.startsWith('/')) {
    return src
  }
  return `${API_URL}/uploads/${src}`
}

function isVideoMedia(src) {
  if (!src || typeof src !== 'string') return false
  const clean = src.split('?')[0].toLowerCase()
  return clean.endsWith('.mp4') || clean.endsWith('.webm') || clean.endsWith('.mov') || clean.includes('/video/upload/')
}

// ═════════════════════════════════════════════════════════════════════════
// INSTAGRAM STORY VIEWER
// ═════════════════════════════════════════════════════════════════════════
function StoryViewer({ highlight, onClose }) {
  const slides = Array.isArray(highlight?.stories) && highlight.stories.length > 0
    ? highlight.stories
    : (highlight?.cover ? [highlight.cover] : ['/og-image.png'])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [progress, setProgress] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [replyFocused, setReplyFocused] = useState(false)
  const [storyMuted, setStoryMuted] = useState(false)
  const [storyVolume, setStoryVolume] = useState(0.85)
  const [showVolumeBar, setShowVolumeBar] = useState(false)
  const [slideDurationMs, setSlideDurationMs] = useState(4000)
  const storyVideoRef = useRef(null)
  const timerRef = useRef(null)
  const startTimeRef = useRef(null)
  const elapsedRef = useRef(0)

  // Lock body scroll when open
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  // Animation frame based timer for smooth progress
  useEffect(() => {
    if (isPaused || replyFocused) return

    startTimeRef.current = performance.now() - elapsedRef.current

    function tick(now) {
      const elapsed = now - startTimeRef.current
      const pct = Math.min(elapsed / slideDurationMs, 1)
      setProgress(pct)

      if (pct >= 1) {
        // Move to next story
        elapsedRef.current = 0
        if (currentIndex < slides.length - 1) {
          setCurrentIndex(i => i + 1)
        } else {
          onClose()
        }
        return
      }
      timerRef.current = requestAnimationFrame(tick)
    }

    timerRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(timerRef.current)
  }, [currentIndex, isPaused, replyFocused, slideDurationMs, slides.length, onClose])

  // Reset progress on index change
  useEffect(() => {
    setProgress(0)
    elapsedRef.current = 0
    setSlideDurationMs(4000)
  }, [currentIndex])

  function handlePause() {
    setIsPaused(true)
    elapsedRef.current = performance.now() - startTimeRef.current
  }

  function handleResume() {
    setIsPaused(false)
  }

  function goNext() {
    elapsedRef.current = 0
    if (currentIndex < slides.length - 1) {
      setCurrentIndex(i => i + 1)
    } else {
      onClose()
    }
  }

  function goPrev() {
    elapsedRef.current = 0
    if (currentIndex > 0) {
      setCurrentIndex(i => i - 1)
    }
  }

  const activeMediaUrl = resolveStoryMedia(slides[currentIndex])
  const coverUrl = resolveStoryMedia(highlight?.cover)

  useEffect(() => {
    const vid = storyVideoRef.current
    if (!vid) return
    vid.volume = storyVolume
    vid.muted = storyMuted
    const playPromise = vid.play()
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Fallback if mobile browser blocks unmuted autoplay
        setStoryMuted(true)
        vid.muted = true
        vid.play().catch(() => {})
      })
    }
  }, [activeMediaUrl, storyMuted, storyVolume])

  return createPortal(
    <div className="story-viewer-overlay" onClick={onClose}>
      <div className="story-viewer-container" onClick={e => e.stopPropagation()}>
        {/* Progress bars */}
        <div className="story-progress-bar-container">
          {slides.map((_, i) => (
            <div key={i} className="story-progress-track">
              <div
                className="story-progress-fill"
                style={{
                  width: i < currentIndex ? '100%' : i === currentIndex ? `${progress * 100}%` : '0%',
                  transition: i === currentIndex ? 'none' : 'none',
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="story-header">
          <div className="story-header-left">
            {coverUrl ? (
              <img src={coverUrl} alt="" className="story-header-avatar" />
            ) : (
              <div className="story-header-avatar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1e293b', fontSize: '16px' }}>
                {highlight?.emoji || '✨'}
              </div>
            )}
            <span className="story-header-name">caseily</span>
            <span className="story-header-time">• {highlight.label}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {/* Audio / Volume Controls */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '6px' }}>
              {showVolumeBar && (
                <div
                  onClick={e => e.stopPropagation()}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    background: 'rgba(15, 23, 42, 0.72)',
                    border: '1px solid rgba(255,255,255,0.22)',
                    backdropFilter: 'blur(10px)'
                  }}
                >
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    aria-label="Story volume"
                    value={storyMuted ? 0 : storyVolume}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value)
                      setStoryVolume(v)
                      setStoryMuted(v === 0)
                      if (storyVideoRef.current) {
                        storyVideoRef.current.volume = v
                        storyVideoRef.current.muted = v === 0
                      }
                    }}
                    style={{ width: '68px', accentColor: '#3b82f6', cursor: 'pointer' }}
                  />
                </div>
              )}
              <button
                type="button"
                aria-label={storyMuted ? 'Unmute story sound' : 'Mute story sound'}
                onClick={(e) => {
                  e.stopPropagation()
                  const nextMuted = !storyMuted
                  setStoryMuted(nextMuted)
                  if (!nextMuted && storyVolume === 0) setStoryVolume(0.85)
                  if (storyVideoRef.current) {
                    storyVideoRef.current.muted = nextMuted
                    storyVideoRef.current.volume = storyVolume || 0.85
                  }
                }}
                style={{
                  background: 'rgba(15, 23, 42, 0.56)',
                  border: '1px solid rgba(255,255,255,0.24)',
                  borderRadius: '999px',
                  color: '#fff',
                  cursor: 'pointer',
                  padding: '5px 9px',
                  fontSize: '12px',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <span>{storyMuted ? '🔇' : '🔊'}</span>
              </button>
              <button
                type="button"
                aria-label="Adjust volume slider"
                title="Adjust volume"
                onClick={(e) => {
                  e.stopPropagation()
                  setShowVolumeBar(v => !v)
                }}
                style={{
                  background: showVolumeBar ? 'rgba(59, 130, 246, 0.6)' : 'rgba(15, 23, 42, 0.56)',
                  border: '1px solid rgba(255,255,255,0.24)',
                  borderRadius: '999px',
                  color: '#fff',
                  cursor: 'pointer',
                  padding: '5px 8px',
                  fontSize: '11px',
                  fontWeight: '700'
                }}
              >
                Vol
              </button>
            </div>

            <button className="story-close-btn" onClick={onClose}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
        </div>

        {/* Story media (image or video) */}
        {isVideoMedia(activeMediaUrl) ? (
          <video
            ref={storyVideoRef}
            key={activeMediaUrl}
            src={activeMediaUrl}
            autoPlay
            playsInline
            muted={storyMuted}
            loop
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget?.duration
              if (Number.isFinite(dur) && dur > 0) {
                setSlideDurationMs(Math.min(Math.max(dur * 1000, 4000), 20000))
              }
            }}
            className="story-image"
          />
        ) : (
          <img
            src={activeMediaUrl}
            alt={`Story ${currentIndex + 1}`}
            className="story-image"
            draggable={false}
          />
        )}

        {/* Touch zones */}
        <div
          className="story-touch-left"
          onClick={goPrev}
          onMouseDown={handlePause}
          onMouseUp={handleResume}
          onTouchStart={handlePause}
          onTouchEnd={handleResume}
        />
        <div
          className="story-touch-right"
          onClick={goNext}
          onMouseDown={handlePause}
          onMouseUp={handleResume}
          onTouchStart={handlePause}
          onTouchEnd={handleResume}
        />

        {/* Story Reply Bar: WhatsApp (9167788773) & Arattai (@Caseilyplus) */}
        <div
          onClick={e => e.stopPropagation()}
          onMouseDown={e => e.stopPropagation()}
          onTouchStart={e => e.stopPropagation()}
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '28px 12px max(16px, env(safe-area-inset-bottom))',
            background: 'linear-gradient(to top, rgba(0, 0, 0, 0.88) 0%, rgba(0, 0, 0, 0.45) 65%, transparent 100%)',
            zIndex: 25,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            boxSizing: 'border-box'
          }}
        >
          <input
            type="text"
            value={replyText}
            onFocus={() => {
              setReplyFocused(true)
              handlePause()
            }}
            onBlur={() => {
              setReplyFocused(false)
              handleResume()
            }}
            onChange={e => setReplyText(e.target.value)}
            placeholder={`Reply to "${highlight?.label || 'Story'}"...`}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '10px 14px',
              borderRadius: '999px',
              border: '1px solid rgba(255, 255, 255, 0.34)',
              background: 'rgba(15, 23, 42, 0.62)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              color: '#ffffff',
              fontSize: '13.5px',
              outline: 'none'
            }}
          />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <a
              href={`https://wa.me/919167788773?text=${encodeURIComponent(replyText.trim() ? `Reply to Caseily Story (${highlight?.label || 'Spotlight'}): ${replyText.trim()}` : `Hi Caseily! Replying to your "${highlight?.label || 'Spotlight'}" story`)}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '10px 10px',
                borderRadius: '999px',
                background: '#16a34a',
                color: '#ffffff',
                textDecoration: 'none',
                fontSize: '12.5px',
                fontWeight: '800',
                boxShadow: '0 4px 12px rgba(22, 163, 74, 0.35)'
              }}
            >
              <span>💬</span>
              <span>Reply on WhatsApp</span>
            </a>
            <a
              href={`https://aratt.ai/message/@Caseilyplus?text=${encodeURIComponent(replyText.trim() ? `Reply to Caseily Story (${highlight?.label || 'Spotlight'}): ${replyText.trim()}` : `Hi Caseilyplus! Replying to your "${highlight?.label || 'Spotlight'}" story`)}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '10px 10px',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #172554, #1e40af)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#ffffff',
                textDecoration: 'none',
                fontSize: '12.5px',
                fontWeight: '800',
                boxShadow: '0 4px 12px rgba(30, 64, 175, 0.35)'
              }}
            >
              <span>💠</span>
              <span>Reply on Arattai</span>
            </a>
          </div>
        </div>
      </div>
    </div>,
    document.body
  )
}

// ═════════════════════════════════════════════════════════════════════════
// REEL VIEWER
// ═════════════════════════════════════════════════════════════════════════
function ReelViewer({ initialNum, allReels, onClose }) {
  const [currentIndex, setCurrentIndex] = useState(initialNum)
  const totalReels = allReels.length;

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  function goNext(e) {
    if (e) e.stopPropagation()
    if (currentIndex < totalReels - 1) setCurrentIndex(n => n + 1)
  }

  function goPrev(e) {
    if (e) e.stopPropagation()
    if (currentIndex > 0) setCurrentIndex(n => n - 1)
  }

  const [touchStartV, setTouchStartV] = useState(0)
  function handleTouchStart(e) { setTouchStartV(e.touches[0].clientY) }
  function handleTouchEnd(e) {
    const touchEndV = e.changedTouches[0].clientY
    if (touchStartV - touchEndV > 50) goNext(e)
    else if (touchEndV - touchStartV > 50) goPrev(e)
  }

  const currentReel = allReels[currentIndex];

  return (
    <div className="story-viewer-overlay" onClick={onClose} style={{ zIndex: 9999 }}>
      <div className="story-viewer-container" style={{ backgroundColor: '#000', borderRadius: '16px', overflow: 'hidden', position: 'relative' }} onClick={e => e.stopPropagation()} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <button style={{ position: 'absolute', top: '16px', right: '16px', zIndex: 10, background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', cursor: 'pointer' }} onClick={onClose}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>

        <video
          key={currentIndex}
          src={currentReel.videoSrc}
          autoPlay
          loop
          playsInline
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />

        <div style={{ position: 'absolute', bottom: '0', left: '0', right: '0', padding: '16px 16px 24px', color: '#fff', fontSize: '15px', fontWeight: 'bold', zIndex: 2, textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
          {currentReel.text}
        </div>
      </div>
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════
// EVENT COUNTDOWN
// ═════════════════════════════════════════════════════════════════════════
function EventCountdown() {
  const [timeLeft, setTimeLeft] = useState('')
  useEffect(() => {
    const targetDate = new Date('2026-09-09T10:00:00-07:00').getTime();
    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate - now;
      if (distance < 0) {
        setTimeLeft('Event Started!');
        clearInterval(interval);
        return;
      }
      const days = Math.floor(distance / (1000 * 60 * 60 * 24));
      const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);
      setTimeLeft(`${days}d ${hours}h ${minutes}m ${seconds}s`);
    }, 1000);
    return () => clearInterval(interval);
  }, []);
  
  return (
    <div style={{ fontSize: '42px', fontWeight: '900', color: '#1e3fd1', textAlign: 'center', marginBottom: '24px' }}>
      {timeLeft || 'Loading...'}
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════
// SPLASH SCREEN
// ═════════════════════════════════════════════════════════════════════════
function SplashScreen() {
  const [isVisible, setIsVisible] = useState(true)
  const [isFadingOut, setIsFadingOut] = useState(false)
  const [dots, setDots] = useState('')

  useEffect(() => {
    if (!isVisible) return

    document.body.style.overflow = 'hidden'

    const dotTimer = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.')
    }, 400)

    const fadeOutTimer = setTimeout(() => {
      setIsFadingOut(true)
    }, 2600)

    const unmountTimer = setTimeout(() => {
      setIsVisible(false)
      document.body.style.overflow = ''
    }, 3000)

    return () => {
      clearInterval(dotTimer)
      clearTimeout(fadeOutTimer)
      clearTimeout(unmountTimer)
      document.body.style.overflow = ''
    }
  }, [isVisible])

  if (!isVisible) return null

  return (
    <div className={`splash-v2 ${isFadingOut ? 'fade-out' : ''}`}>
      <div className="splash-v2-tags">
        <div className="splash-v2-tag tag-1" style={{ '--rotation': 'rotate(-8deg)' }}>SILICONE GRIP</div>
        <div className="splash-v2-tag tag-2" style={{ '--rotation': 'rotate(12deg)' }}>MAGSAFE READY</div>
        <div className="splash-v2-tag tag-3" style={{ '--rotation': 'rotate(5deg)' }}>DROP TESTED</div>
        <div className="splash-v2-tag tag-4" style={{ '--rotation': 'rotate(-15deg)' }}>CUSTOM PRINTS</div>
        <div className="splash-v2-tag tag-5" style={{ '--rotation': 'rotate(10deg)' }}>SLIM ARMOR</div>
      </div>
      
      <div className="splash-v2-top">
        <div className="splash-v2-mark">
          <div className="splash-v2-mark-block"></div>
          <div className="splash-v2-mark-block"></div>
        </div>
      </div>

      <div className="splash-v2-center">
        <div className="splash-v2-headline" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div className="splash-v2-wordmark">CASEILY</div>
          <div style={{
            background: '#ffffff',
            color: '#1e3fd1',
            padding: '4px 20px',
            borderRadius: '8px',
            fontSize: '32px',
            fontWeight: '900',
            marginTop: '8px',
            boxShadow: '0 8px 16px rgba(0,0,0,0.2), inset 0 2px 4px rgba(255,255,255,0.8)',
            transform: 'rotate(-4deg)',
            letterSpacing: '1px'
          }}>
            INSIDER
          </div>
        </div>
        
        <div className="splash-v2-bottom-shape">
          <div className="splash-v2-circle"></div>
          <div className="splash-v2-bar"></div>
          <div className="splash-v2-circle"></div>
        </div>
      </div>

      <div className="splash-v2-footer">
        <div className="splash-v2-button">
          Unboxing Your Case{dots}
        </div>
      </div>
    </div>
  )
}

const API_URL = import.meta.env.VITE_API_URL || ''
const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
const WS_URL = API_URL ? API_URL.replace(/^http/, 'ws') + '/api/chat/ws' : `${protocol}//${window.location.host}/api/chat/ws`;

function formatIosTimeAgo(isoString) {
  if (!isoString) return 'now'
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) return 'now'
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed.getTime()) / 1000))
  if (diffSec < 45) return 'now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  return `${Math.floor(diffSec / 86400)}d ago`
}

function resolveNotifThumb(thumb, apiBase) {
  if (!thumb || typeof thumb !== 'string') return ''
  if (thumb.startsWith('http://') || thumb.startsWith('https://') || thumb.startsWith('data:')) return thumb
  if (thumb.startsWith('/')) return `${apiBase || ''}${thumb}`
  return `${apiBase || ''}/uploads/${thumb}`
}

function IosNotificationBanner({ notification, closing, theme, onDismiss, onOpen }) {
  const touchStartY = useRef(null)
  if (!notification) return null
  const thumbUrl = resolveNotifThumb(notification.thumbnail, API_URL)
  const isDark = theme === 'dark'

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={() => onOpen(notification)}
      onTouchStart={(e) => {
        touchStartY.current = e.touches?.[0]?.clientY ?? null
      }}
      onTouchEnd={(e) => {
        if (touchStartY.current === null) return
        const endY = e.changedTouches?.[0]?.clientY ?? touchStartY.current
        if (endY - touchStartY.current < -22) {
          e.stopPropagation()
          onDismiss()
        }
        touchStartY.current = null
      }}
      className={`ios-notif-banner ${isDark ? 'ios-notif-banner-dark' : ''} ${closing ? 'ios-notif-exit' : ''}`}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
        {/* iOS Squircle App Badge */}
        <div
          style={{
            position: 'relative',
            width: '40px',
            height: '40px',
            borderRadius: '11px',
            background: 'linear-gradient(145deg, #0b1120 0%, #172554 58%, #1e3a8a 100%)',
            color: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: '900',
            fontSize: '18px',
            letterSpacing: '-0.5px',
            flexShrink: 0,
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.28), inset 0 1px 0 rgba(255,255,255,0.22)'
          }}
        >
          C
          <span
            style={{
              position: 'absolute',
              right: '-4px',
              bottom: '-4px',
              width: '18px',
              height: '18px',
              borderRadius: '50%',
              background: isDark ? '#1e293b' : '#ffffff',
              border: isDark ? '1.5px solid #0f172a' : '1.5px solid #f1f5f9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '10px',
              boxShadow: '0 2px 5px rgba(0,0,0,0.18)'
            }}
          >
            {notification.icon || '🔔'}
          </span>
        </div>

        {/* Center Notification Preview Content */}
        <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '2px' }}>
            <span
              style={{
                fontSize: '10.5px',
                fontWeight: '700',
                letterSpacing: '0.35px',
                textTransform: 'uppercase',
                color: isDark ? 'rgba(226, 232, 240, 0.7)' : '#475569',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {notification.app || 'CASEILY INSIDER'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
              <span style={{ fontSize: '11px', fontWeight: '600', color: isDark ? '#94a3b8' : '#64748b' }}>
                {formatIosTimeAgo(notification.created_at)}
              </span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={(e) => {
                  e.stopPropagation()
                  onDismiss()
                }}
                style={{
                  width: '18px',
                  height: '18px',
                  borderRadius: '50%',
                  border: 'none',
                  background: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)',
                  color: isDark ? '#e2e8f0' : '#475569',
                  fontSize: '11px',
                  fontWeight: '800',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  padding: 0,
                  lineHeight: 1
                }}
              >
                ✕
              </button>
            </div>
          </div>

          <div
            style={{
              fontSize: '13.5px',
              fontWeight: '800',
              color: isDark ? '#ffffff' : '#0f172a',
              lineHeight: 1.25,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {notification.title || 'Caseily Update'}
          </div>
          <div
            style={{
              fontSize: '12.5px',
              fontWeight: '500',
              color: isDark ? 'rgba(226, 232, 240, 0.88)' : '#334155',
              lineHeight: 1.32,
              marginTop: '1px',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            }}
          >
            {notification.text}
          </div>
        </div>

        {/* Optional Media Thumbnail Preview */}
        {thumbUrl && (
          <img
            src={thumbUrl}
            alt=""
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              objectFit: 'cover',
              flexShrink: 0,
              border: isDark ? '1px solid rgba(255,255,255,0.16)' : '1px solid rgba(15,23,42,0.08)'
            }}
          />
        )}
      </div>

      {/* Subtle iOS swipe-up grabber bar */}
      <div
        aria-hidden="true"
        style={{
          width: '32px',
          height: '3.5px',
          borderRadius: '999px',
          background: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.16)',
          margin: '7px auto 0'
        }}
      />
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════
// LIVE CHAT COMPONENT
// ═════════════════════════════════════════════════════════════════════════

// ═════════════════════════════════════════════════════════════════════════
// ADMIN DASHBOARD
// ═════════════════════════════════════════════════════════════════════════
function AdminDashboard({ onReelsUpdated }) {
  const [token, setToken] = useState(localStorage.getItem('caseily-admin-token') || '')
  const [password, setPassword] = useState('')
  const [reviews, setReviews] = useState([])
  const [loginError, setLoginError] = useState('')
  const [loadingReviews, setLoadingReviews] = useState(false)
  const [adminTab, setAdminTab] = useState('reviews')
  const [insiders, setInsiders] = useState([])
  const [loadingInsiders, setLoadingInsiders] = useState(false)
  const [insiderForm, setInsiderForm] = useState({ type: 'text', content: '', target: 'feed' })
  const [pollOptions, setPollOptions] = useState(['', ''])
  const [insiderPhotos, setInsiderPhotos] = useState([])
  const [adminNotifications, setAdminNotifications] = useState([])
  const [loadingNotifications, setLoadingNotifications] = useState(false)
  const [notifForm, setNotifForm] = useState({ title: '', text: '' })
  const [news, setNews] = useState([])
  const [loadingNews, setLoadingNews] = useState(false)
  const [newsForm, setNewsForm] = useState({ title: '', category: 'Updates', content: '', color: '#3b82f6' })
  const [newsPhoto, setNewsPhoto] = useState(null)
  const [vipRequests, setVipRequests] = useState([])
  const [loadingVip, setLoadingVip] = useState(false)
  const [registeredUsers, setRegisteredUsers] = useState([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [selectedUserActivity, setSelectedUserActivity] = useState(null)
  const [loadingUserActivity, setLoadingUserActivity] = useState(false)
  const [userActionBusy, setUserActionBusy] = useState('')
  const [adminDrops, setAdminDrops] = useState([])
  const [loadingDrops, setLoadingDrops] = useState(false)
  const [dropForm, setDropForm] = useState({ title: '', subtitle: '', price: '', expires: '', expireColor: '#fef08a', expireText: '#854d0e', disabled: false })
  const [dropImage, setDropImage] = useState(null)
  const [adminEvents, setAdminEvents] = useState([])
  const [adminStageOpen, setAdminStageOpen] = useState(false)
  const [stageToggleBusy, setStageToggleBusy] = useState(false)
  const [loadingEvents, setLoadingEvents] = useState(false)
  const [eventForm, setEventForm] = useState({ title: '', description: '', date: '', time: '', location: '', video_url: '', banner_url: '' })
  const [adminReels, setAdminReels] = useState([])
  const [loadingReels, setLoadingReels] = useState(false)
  const [reelCaption, setReelCaption] = useState('')
  const [reelVideoFile, setReelVideoFile] = useState(null)
  const [reelPreviewUrl, setReelPreviewUrl] = useState('')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadStatusText, setUploadStatusText] = useState('')
  const [uploadingReel, setUploadingReel] = useState(false)
  const [reelError, setReelError] = useState('')
  const [reelSuccess, setReelSuccess] = useState('')
  const [reuploadingId, setReuploadingId] = useState(null)
  const [adminStories, setAdminStories] = useState([])
  const [loadingStories, setLoadingStories] = useState(false)
  const [storyForm, setStoryForm] = useState({ label: '', emoji: '' })
  const [storyCoverFile, setStoryCoverFile] = useState(null)
  const [storySlideFiles, setStorySlideFiles] = useState([])
  const [storySubmitting, setStorySubmitting] = useState(false)
  const [storyError, setStoryError] = useState('')
  const [storySuccess, setStorySuccess] = useState('')
  const [adminSuggestions, setAdminSuggestions] = useState([])
  const [loadingSuggestions, setLoadingSuggestions] = useState(false)
  const [adminScreenings, setAdminScreenings] = useState([])
  const [loadingScreenings, setLoadingScreenings] = useState(false)
  const [screeningForm, setScreeningForm] = useState({ title: '', video_url: '', host_name: 'CASEILYplus+', description: '' })
  const isLoggedIn = !!token

  // Generate and cleanup object URL for local video preview
  useEffect(() => {
    if (!reelVideoFile) {
      setReelPreviewUrl('')
      return
    }
    const url = URL.createObjectURL(reelVideoFile)
    setReelPreviewUrl(url)
    return () => {
      URL.revokeObjectURL(url)
    }
  }, [reelVideoFile])

  async function fetchAdminReels() {
    setLoadingReels(true)
    try {
      // Admin endpoint includes reels with status="missing" so they can be re-uploaded
      const res = await fetch(`${API_URL}/api/admin/reels`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: 'no-store'
      })
      if (res.ok) {
        const data = await res.json()
        setAdminReels(data.reels || [])
      } else {
        const fallbackRes = await fetch(`${API_URL}/api/reels`, { cache: 'no-store' })
        const fallbackData = await fallbackRes.json()
        setAdminReels(fallbackData.reels || [])
      }
    } catch (err) { console.error(err) }
    setLoadingReels(false)
  }

  async function handleCreateReel(e) {
    e.preventDefault()
    if (!reelVideoFile) {
      setReelError('Please select a video file (.mp4, .mov, or .webm)')
      return
    }
    if (!reelCaption.trim()) {
      setReelError('Please provide a caption')
      return
    }

    setUploadingReel(true)
    setReelError('')
    setReelSuccess('')
    setUploadProgress(0)
    setUploadStatusText('Preparing video upload...')

    try {
      // 1. Upload video directly to persistent storage (Cloudinary / CDN)
      const uploadRes = await uploadReelVideo({
        file: reelVideoFile,
        token,
        API_URL,
        onProgress: (pct, msg) => {
          setUploadProgress(pct)
          setUploadStatusText(msg)
        }
      })

      setUploadStatusText('Saving reel metadata to database...')

      // 2. Save metadata to MongoDB
      const res = await fetch(`${API_URL}/api/admin/reels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          caption: reelCaption.trim(),
          video_url: uploadRes.video_url,
          thumbnail_url: uploadRes.thumbnail_url,
          duration: uploadRes.duration || 0,
          mime_type: uploadRes.mime_type || 'video/mp4',
          storage_id: uploadRes.storage_id || null
        })
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.detail || 'Failed to save reel metadata')
      }

      const saved = await res.json()

      // Optimistic state update
      if (saved.reel) {
        setAdminReels(prev => [saved.reel, ...prev.filter(r => r.id !== saved.reel.id)])
      }

      setReelCaption('')
      setReelVideoFile(null)
      setReelPreviewUrl('')
      const fileInput = document.getElementById('reel-video-input')
      if (fileInput) fileInput.value = ''
      setReelSuccess('✓ Reel published successfully! It is now live on the website and full-screen player.')

      fetchAdminReels()
      window.dispatchEvent(new Event('caseily_reels_updated'))
      window.dispatchEvent(new Event('caseily_notifications_updated'))
      if (onReelsUpdated) onReelsUpdated()
    } catch (err) {
      setReelError(err.message || 'Upload failed')
    } finally {
      setUploadingReel(false)
      setUploadProgress(0)
      setUploadStatusText('')
    }
  }

  async function handleReuploadVideo(reelId, file) {
    if (!file) return
    setReuploadingId(reelId)
    setReelError('')
    setReelSuccess('')
    setUploadProgress(0)
    setUploadStatusText(`Re-uploading video for reel ${reelId}...`)

    try {
      const uploadRes = await uploadReelVideo({
        file,
        token,
        API_URL,
        onProgress: (pct, msg) => {
          setUploadProgress(pct)
          setUploadStatusText(msg)
        }
      })

      const res = await fetch(`${API_URL}/api/admin/reels/${reelId}/reupload`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          video_url: uploadRes.video_url,
          thumbnail_url: uploadRes.thumbnail_url,
          storage_id: uploadRes.storage_id || null,
          duration: uploadRes.duration || 0,
          mime_type: uploadRes.mime_type || 'video/mp4'
        })
      })

      if (!res.ok) {
        throw new Error('Failed to update reel record with new video')
      }

      setReelSuccess('✓ Video recovered and re-uploaded! The reel is now published and active.')
      fetchAdminReels()
      window.dispatchEvent(new Event('caseily_reels_updated'))
      window.dispatchEvent(new Event('caseily_notifications_updated'))
      if (onReelsUpdated) onReelsUpdated()
    } catch (err) {
      setReelError(err.message || 'Re-upload failed')
    } finally {
      setReuploadingId(null)
      setUploadProgress(0)
      setUploadStatusText('')
    }
  }

  async function handleDeleteReel(id) {
    if (!window.confirm('Delete this reel permanently?')) return
    // Optimistic delete
    setAdminReels(prev => prev.filter(r => r.id !== id))
    try {
      const res = await fetch(`${API_URL}/api/admin/reels/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        fetchAdminReels()
        window.dispatchEvent(new Event('caseily_reels_updated'))
        if (onReelsUpdated) onReelsUpdated()
      }
    } catch (err) { console.error(err) }
  }

  async function fetchAdminEvents() {
    setLoadingEvents(true)
    try {
      const [res, stageRes] = await Promise.all([
        fetch(`${API_URL}/api/events`),
        fetch(`${API_URL}/api/stage/status`, { cache: 'no-store' }).catch(() => null)
      ])
      const data = await res.json()
      setAdminEvents(Array.isArray(data) ? data : [])
      if (stageRes && stageRes.ok) {
        const sData = await stageRes.json()
        setAdminStageOpen(Boolean(sData?.is_open))
      }
    } catch (err) { console.error(err) }
    setLoadingEvents(false)
  }

  async function handleToggleAdminStage(nextOpen) {
    setStageToggleBusy(true)
    try {
      const res = await fetch(`${API_URL}/api/admin/stage/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ is_open: nextOpen })
      })
      if (res.status === 401) { handleLogout(); return }
      if (res.ok) {
        setAdminStageOpen(Boolean(nextOpen))
        window.dispatchEvent(new Event('caseily_stage_updated'))
        window.dispatchEvent(new Event('caseily_notifications_updated'))
      }
    } catch (err) { console.error(err) }
    setStageToggleBusy(false)
  }

  async function handleClearStageChat(eventId, label = 'Stage') {
    if (!window.confirm(`Clear all chat messages in ${label}?`)) return
    try {
      const res = await fetch(`${API_URL}/api/admin/events/${encodeURIComponent(eventId)}/messages`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { handleLogout(); return }
      if (res.ok) {
        window.dispatchEvent(new Event('caseily_stage_updated'))
        alert(`✓ Cleared chat for ${label}`)
      }
    } catch (err) { console.error(err) }
  }

  async function handleCreateEvent(e) {
    e.preventDefault()
    try {
      const res = await fetch(`${API_URL}/api/admin/events`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(eventForm)
      })
      if (res.ok) {
        setEventForm({ title: '', description: '', date: '', time: '', location: '', video_url: '', banner_url: '' })
        fetchAdminEvents()
        window.dispatchEvent(new Event('caseily_notifications_updated'))
      }
    } catch (err) { console.error(err) }
  }

  async function handleDeleteEvent(id) {
    if (!window.confirm('Delete event?')) return
    try {
      const res = await fetch(`${API_URL}/api/admin/events/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) fetchAdminEvents()
    } catch (err) { console.error(err) }
  }

  async function fetchUsers() {
    setLoadingUsers(true)
    try {
      const res = await fetch(`${API_URL}/api/auth/users`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { handleLogout(); return }
      const data = await res.json()
      setRegisteredUsers(Array.isArray(data) ? data : [])
    } catch (err) { console.error(err) }
    setLoadingUsers(false)
  }

  async function handleLogin(e) {
    e.preventDefault()
    setLoginError('')
    try {
      const form = new FormData()
      form.append('password', password)
      const res = await fetch(`${API_URL}/api/admin/login`, { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || 'Login failed')
      setToken(data.token)
      localStorage.setItem('caseily-admin-token', data.token)
    } catch (err) {
      setLoginError(err.message)
    }
  }

  function handleLogout() {
    setToken('')
    localStorage.removeItem('caseily-admin-token')
  }

  async function fetchAdminDrops() {
    setLoadingDrops(true)
    try {
      const res = await fetch(`${API_URL}/api/admin/drops`)
      const data = await res.json()
      setAdminDrops(Array.isArray(data) ? data : [])
    } catch (err) { console.error(err) }
    setLoadingDrops(false)
  }

  async function handleDropSubmit(e) {
    e.preventDefault()
    try {
      const form = new FormData()
      form.append('title', dropForm.title)
      form.append('subtitle', dropForm.subtitle)
      form.append('price', dropForm.price)
      form.append('expires', dropForm.expires)
      form.append('expireColor', dropForm.expireColor)
      form.append('expireText', dropForm.expireText)
      form.append('disabled', dropForm.disabled)
      if (dropImage) form.append('image', dropImage)
      
      const res = await fetch(`${API_URL}/api/admin/drops`, { method: 'POST', body: form })
      if (res.ok) {
        setDropForm({ title: '', subtitle: '', price: '', expires: '', expireColor: '#fef08a', expireText: '#854d0e', disabled: false })
        setDropImage(null)
        fetchAdminDrops()
        window.dispatchEvent(new Event('caseily_notifications_updated'))
      }
    } catch (err) { console.error(err) }
  }

  async function handleDropDelete(id) {
    try {
      await fetch(`${API_URL}/api/admin/drops/${id}`, { method: 'DELETE' })
      fetchAdminDrops()
    } catch (err) { console.error(err) }
  }

  async function fetchReviews() {
    setLoadingReviews(true)
    try {
      const res = await fetch(`${API_URL}/api/admin/reviews`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (!res.ok) { handleLogout(); return }
      setReviews(data.reviews || [])
    } catch (err) { console.error(err) }
    setLoadingReviews(false)
  }

  async function fetchInsiders() {
    setLoadingInsiders(true)
    try {
      const res = await fetch(`${API_URL}/api/insiders`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      setInsiders(data.posts || [])
    } catch (err) { console.error(err) }
    setLoadingInsiders(false)
  }

  async function fetchAdminNotifications() {
    setLoadingNotifications(true)
    try {
      const res = await fetch(`${API_URL}/api/notifications`)
      const data = await res.json()
      setAdminNotifications(data.notifications || [])
    } catch (err) { console.error(err) }
    setLoadingNotifications(false)
  }

  async function fetchNews() {
    setLoadingNews(true)
    try {
      const res = await fetch(`${API_URL}/api/news`)
      const data = await res.json()
      setNews(data.news || [])
    } catch (err) { console.error(err) }
    setLoadingNews(false)
  }

  async function fetchAdminStories() {
    setLoadingStories(true)
    try {
      const res = await fetch(`${API_URL}/api/admin/stories`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store'
      })
      if (res.status === 401) { handleLogout(); return }
      const data = await res.json()
      setAdminStories(data.stories || [])
    } catch (err) { console.error(err) }
    setLoadingStories(false)
  }

  async function handleCreateStory(e) {
    e.preventDefault()
    if (!storyForm.label.trim()) {
      setStoryError('Please enter a story title/label.')
      return
    }
    setStorySubmitting(true)
    setStoryError('')
    setStorySuccess('')
    try {
      const form = new FormData()
      form.append('label', storyForm.label.trim())
      form.append('emoji', storyForm.emoji.trim())
      if (storyCoverFile) {
        form.append('cover', storyCoverFile)
      }
      if (storySlideFiles && storySlideFiles.length > 0) {
        Array.from(storySlideFiles).forEach(file => form.append('slides', file))
      }
      const res = await fetch(`${API_URL}/api/admin/stories`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to publish story')
      }
      setStoryForm({ label: '', emoji: '' })
      setStoryCoverFile(null)
      setStorySlideFiles([])
      const coverInput = document.getElementById('admin-story-cover-input')
      const slidesInput = document.getElementById('admin-story-slides-input')
      if (coverInput) coverInput.value = ''
      if (slidesInput) slidesInput.value = ''
      setStorySuccess('✓ Story published to Spotlight & saved to database!')
      fetchAdminStories()
      window.dispatchEvent(new Event('caseily_stories_updated'))
      window.dispatchEvent(new Event('caseily_notifications_updated'))
    } catch (err) {
      setStoryError(err.message || 'Failed to upload story')
    } finally {
      setStorySubmitting(false)
    }
  }

  async function handleAddStorySlides(storyId, files) {
    if (!files || files.length === 0) return
    try {
      const form = new FormData()
      Array.from(files).forEach(f => form.append('slides', f))
      const res = await fetch(`${API_URL}/api/admin/stories/${storyId}/slides`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        alert(d.detail || 'Failed to add slides')
        return
      }
      fetchAdminStories()
      window.dispatchEvent(new Event('caseily_stories_updated'))
      window.dispatchEvent(new Event('caseily_notifications_updated'))
    } catch (err) {
      alert('Failed to upload slides')
    }
  }

  async function handleDeleteStory(storyId) {
    if (!window.confirm('Delete this Spotlight story permanently from the website?')) return
    try {
      const res = await fetch(`${API_URL}/api/admin/stories/${storyId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        setAdminStories(prev => prev.filter(s => s.id !== storyId))
        window.dispatchEvent(new Event('caseily_stories_updated'))
      } else {
        const d = await res.json().catch(() => ({}))
        alert(d.detail || 'Delete failed')
      }
    } catch (err) {
      alert('Error deleting story')
    }
  }

  async function handleDeleteStorySlide(storyId, slideIndex) {
    if (!window.confirm('Delete this individual slide image/video?')) return
    try {
      const res = await fetch(`${API_URL}/api/admin/stories/${storyId}/slides?slide_index=${slideIndex}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        alert(data.detail || 'Failed to delete slide')
        return
      }
      if (data.story) {
        setAdminStories(prev => prev.map(s => s.id === storyId ? data.story : s))
      } else {
        fetchAdminStories()
      }
      window.dispatchEvent(new Event('caseily_stories_updated'))
    } catch (err) {
      alert('Error deleting slide')
    }
  }

  async function handleUpdateStoryCover(storyId, file) {
    if (!file) return
    try {
      const form = new FormData()
      form.append('cover', file)
      const res = await fetch(`${API_URL}/api/admin/stories/${storyId}/cover`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
        body: form
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        alert(data.detail || 'Failed to update highlight cover')
        return
      }
      if (data.story) {
        setAdminStories(prev => prev.map(s => s.id === storyId ? data.story : s))
      } else {
        fetchAdminStories()
      }
      window.dispatchEvent(new Event('caseily_stories_updated'))
    } catch (err) {
      alert('Failed to upload cover image')
    }
  }

  async function fetchAdminSuggestions() {
    setLoadingSuggestions(true)
    try {
      const res = await fetch(`${API_URL}/api/admin/suggestions`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store'
      })
      if (res.status === 401) { handleLogout(); return }
      const data = await res.json()
      setAdminSuggestions(Array.isArray(data?.suggestions) ? data.suggestions : [])
    } catch (err) { console.error(err) }
    setLoadingSuggestions(false)
  }

  async function handleDeleteSuggestion(id) {
    if (!window.confirm('Delete this suggestion?')) return
    try {
      const res = await fetch(`${API_URL}/api/admin/suggestions/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { handleLogout(); return }
      if (res.ok) setAdminSuggestions(prev => prev.filter(s => s.id !== id))
    } catch (err) { console.error(err) }
  }

  async function fetchAdminScreenings() {
    setLoadingScreenings(true)
    try {
      const res = await fetch(`${API_URL}/api/admin/screenings`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store'
      })
      if (res.status === 401) { handleLogout(); return }
      const data = await res.json()
      setAdminScreenings(Array.isArray(data?.screenings) ? data.screenings : [])
    } catch (err) { console.error(err) }
    setLoadingScreenings(false)
  }

  async function handleAdminCreateScreening(e) {
    e.preventDefault()
    if (!screeningForm.title.trim() || !screeningForm.video_url.trim()) return
    try {
      const res = await fetch(`${API_URL}/api/admin/screenings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(screeningForm)
      })
      if (res.status === 401) { handleLogout(); return }
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        alert(d.detail || 'Failed to launch screening')
        return
      }
      setScreeningForm({ title: '', video_url: '', host_name: 'CASEILYplus+', description: '' })
      fetchAdminScreenings()
      window.dispatchEvent(new Event('caseily_notifications_updated'))
      window.dispatchEvent(new Event('caseily_screenings_updated'))
    } catch (err) { console.error(err) }
  }

  async function handleScreeningStatus(screeningId, status) {
    try {
      const res = await fetch(`${API_URL}/api/admin/screenings/${screeningId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status })
      })
      if (res.status === 401) { handleLogout(); return }
      if (res.ok) {
        fetchAdminScreenings()
        window.dispatchEvent(new Event('caseily_notifications_updated'))
        window.dispatchEvent(new Event('caseily_screenings_updated'))
      }
    } catch (err) { console.error(err) }
  }

  async function handleDeleteScreening(screeningId) {
    if (!window.confirm('Delete this screening session?')) return
    try {
      const res = await fetch(`${API_URL}/api/admin/screenings/${screeningId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { handleLogout(); return }
      if (res.ok) {
        setAdminScreenings(prev => prev.filter(s => s.id !== screeningId))
        window.dispatchEvent(new Event('caseily_screenings_updated'))
      }
    } catch (err) { console.error(err) }
  }

  async function handleDeleteScreeningComment(screeningId, commentId) {
    try {
      const res = await fetch(`${API_URL}/api/admin/screenings/${screeningId}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) fetchAdminScreenings()
    } catch (err) { console.error(err) }
  }

  useEffect(() => {
    if (isLoggedIn) {
      if (adminTab === 'reviews') fetchReviews()
      if (adminTab === 'insiders') fetchInsiders()
      if (adminTab === 'notifications') fetchAdminNotifications()
      if (adminTab === 'news') fetchNews()
      if (adminTab === 'vip') fetchVipRequests()
      if (adminTab === 'users') fetchUsers()
      if (adminTab === 'drops') fetchAdminDrops()
      if (adminTab === 'events') fetchAdminEvents()
      if (adminTab === 'reels') fetchAdminReels()
      if (adminTab === 'stories') fetchAdminStories()
      if (adminTab === 'suggestions') fetchAdminSuggestions()
      if (adminTab === 'screenings') fetchAdminScreenings()
    }
  }, [isLoggedIn, adminTab])

  async function fetchVipRequests() {
    setLoadingVip(true)
    try {
      const res = await fetch(`${API_URL}/api/admin/vip-requests`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      setVipRequests(data.requests || [])
    } catch (err) { console.error(err) }
    setLoadingVip(false)
  }

  async function handleCreateInsider(e) {
    e.preventDefault()
    const form = new FormData()
    
    if (insiderForm.target === 'feed') {
      form.append('post_type', insiderForm.type)
      form.append('content', insiderForm.content)
      if (insiderForm.type === 'poll') {
        const validOptions = pollOptions.filter(o => o.trim() !== '');
        if (validOptions.length < 2) return alert('Need at least 2 options for poll');
        form.append('poll_options', JSON.stringify(validOptions));
      }
      if (insiderPhotos && insiderPhotos.length > 0) {
        Array.from(insiderPhotos).forEach(file => {
          form.append('images', file)
        })
      }
      try {
        await fetch(`${API_URL}/api/admin/insiders`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: form
        })
      } catch (err) { console.error(err) }
    } else {
      form.append('msg_type', insiderForm.type)
      form.append('text', insiderForm.content)
      form.append('sender_name', 'Admin')
      if (insiderForm.type === 'poll') {
        const validOptions = pollOptions.filter(o => o.trim() !== '');
        if (validOptions.length < 2) return alert('Need at least 2 options for poll');
        form.append('poll_options', JSON.stringify(validOptions));
      }
      if (insiderPhotos && insiderPhotos.length > 0) {
        form.append('image', insiderPhotos[0])
      }
      try {
        await fetch(`${API_URL}/api/insiders/rooms/${insiderForm.target}/messages`, {
          method: 'POST',
          body: form
        })
      } catch (err) { console.error(err) }
    }

    setInsiderForm({ type: 'text', content: '', target: 'feed' })
    setInsiderPhotos([])
    setPollOptions(['', ''])
    fetchInsiders()
    window.dispatchEvent(new Event('caseily_notifications_updated'))
  }

  async function handleDeleteInsider(id) {
    if (!window.confirm('Delete this post?')) return;
    try {
      await fetch(`${API_URL}/api/admin/insiders/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      fetchInsiders()
      if (selectedUserActivity) {
        setSelectedUserActivity(prev => prev ? { ...prev, posts: (prev.posts || []).filter(p => p.id !== id) } : null)
      }
    } catch (err) { console.error(err) }
  }

  async function handleDeleteInsiderComment(postId, commentId) {
    if (!window.confirm('Delete this comment?')) return;
    try {
      const res = await fetch(`${API_URL}/api/admin/insiders/${postId}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { handleLogout(); return }
      if (res.ok) fetchInsiders()
    } catch (err) { console.error(err) }
  }

  async function handleUserStatus(userId, status) {
    setUserActionBusy(userId)
    try {
      const res = await fetch(`${API_URL}/api/auth/admin/users/${userId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status })
      })
      if (res.status === 401) { handleLogout(); return }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        alert(err.detail || 'Failed to update status')
      } else {
        await fetchUsers()
      }
    } catch (err) { console.error(err) }
    setUserActionBusy('')
  }

  async function fetchUserActivity(user) {
    setLoadingUserActivity(true)
    setSelectedUserActivity({ user_id: user.id, name: user.name, posts: [] })
    try {
      const res = await fetch(`${API_URL}/api/auth/admin/users/${user.id}/activity`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { handleLogout(); return }
      if (res.ok) {
        const data = await res.json()
        setSelectedUserActivity(data)
      }
    } catch (err) { console.error(err) }
    setLoadingUserActivity(false)
  }

  async function handleDeleteUserContent(user) {
    if (!window.confirm(`Delete ALL posts, comments, and chat messages created by ${user.name}?`)) return
    setUserActionBusy(user.id)
    try {
      const res = await fetch(`${API_URL}/api/auth/admin/users/${user.id}/content`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { handleLogout(); return }
      if (res.ok) {
        await fetchUsers()
        fetchInsiders()
        if (selectedUserActivity?.user_id === user.id) {
          setSelectedUserActivity({ user_id: user.id, name: user.name, posts: [] })
        }
      }
    } catch (err) { console.error(err) }
    setUserActionBusy('')
  }

  async function handleDeleteUser(user) {
    if (!window.confirm(`Delete user "${user.name}" AND all their posted content permanently?`)) return
    setUserActionBusy(user.id)
    try {
      const res = await fetch(`${API_URL}/api/auth/admin/users/${user.id}?wipe_content=true`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { handleLogout(); return }
      if (res.ok) {
        if (selectedUserActivity?.user_id === user.id) setSelectedUserActivity(null)
        await fetchUsers()
        fetchInsiders()
      }
    } catch (err) { console.error(err) }
    setUserActionBusy('')
  }

  async function handleCreateNotification(e) {
    e.preventDefault()
    if (!notifForm.text.trim()) return alert('Enter notification text')
    try {
      const res = await fetch(`${API_URL}/api/admin/notifications`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(notifForm)
      })
      if (!res.ok) throw new Error(await res.text())
      setNotifForm({ title: '', text: '' })
      fetchAdminNotifications()
      window.dispatchEvent(new Event('caseily_notifications_updated'))
      alert('Notification sent!')
    } catch (err) { alert('Error: ' + err.message) }
  }

  async function handleDeleteNotification(id) {
    if (!window.confirm('Delete this notification?')) return
    try {
      await fetch(`${API_URL}/api/admin/notifications/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      fetchAdminNotifications()
    } catch (err) { console.error(err) }
  }

  async function handleCreateNews(e) {
    e.preventDefault()
    const form = new FormData()
    form.append('title', newsForm.title)
    form.append('category', newsForm.category)
    form.append('content', newsForm.content)
    form.append('color', newsForm.color)
    if (newsPhoto) {
      form.append('photo', newsPhoto)
    }

    try {
      const res = await fetch(`${API_URL}/api/admin/news`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form
      })
      if (!res.ok) {
        const errText = await res.text()
        alert('Failed to publish: ' + errText)
        return
      }
      setNewsForm({ title: '', category: 'Updates', content: '', color: '#3b82f6' })
      setNewsPhoto(null)
      fetchNews()
      window.dispatchEvent(new Event('caseily_notifications_updated'))
      alert('Article published successfully!')
    } catch (err) { 
      console.error(err)
      alert('Error: ' + err.message)
    }
  }

  async function handleDeleteNews(id) {
    if (!window.confirm('Delete this article?')) return;
    try {
      await fetch(`${API_URL}/api/admin/news/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      fetchNews()
    } catch (err) { console.error(err) }
  }

  async function handleVipAction(id, action) {
    try {
      await fetch(`${API_URL}/api/admin/vip-requests/${id}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ action })
      })
      fetchVipRequests()
    } catch (err) { console.error(err) }
  }

  async function handleAction(id, action) {
    try {
      await fetch(`${API_URL}/api/admin/reviews/${id}/${action}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      fetchReviews()
    } catch (err) { console.error(err) }
  }

  async function handleDelete(id) {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    try {
      await fetch(`${API_URL}/api/admin/reviews/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      fetchReviews()
    } catch (err) { console.error(err) }
  }

  if (!isLoggedIn) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%)' }}>
        <form onSubmit={handleLogin} style={{ background: 'var(--bg-card)', padding: '48px 40px', borderRadius: '24px', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', maxWidth: '400px', width: '90%', textAlign: 'center' }}>
          <div style={{ color: '#1e3fd1', fontWeight: 900, fontSize: '32px', marginBottom: '8px', fontFamily: '"Plus Jakarta Sans", sans-serif' }}>CASEILY</div>
          <p style={{ color: '#64748b', marginBottom: '32px', fontSize: '15px' }}>Admin Dashboard</p>
          {loginError && <p style={{ color: '#ef4444', fontSize: '14px', marginBottom: '16px' }}>{loginError}</p>}
          <input
            type="password"
            placeholder="Enter admin password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={{ width: '100%', padding: '16px 20px', borderRadius: '16px', border: '1px solid #e2e8f0', fontSize: '16px', marginBottom: '16px', boxSizing: 'border-box', outline: 'none' }}
            autoFocus
          />
          <button type="submit" style={{ width: '100%', padding: '16px', borderRadius: '16px', background: '#1e3fd1', color: '#fff', fontSize: '16px', fontWeight: '700', border: 'none', cursor: 'pointer' }}>
            Login
          </button>
        </form>
      </div>
    )
  }

  const pending = reviews.filter(r => r.status === 'pending')
  const approved = reviews.filter(r => r.status === 'approved')
  const rejected = reviews.filter(r => r.status === 'rejected')

  function ReviewCard({ r }) {
    return (
      <div style={{ background: 'var(--bg-card)', borderRadius: '16px', padding: '20px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
          <div>
            <div style={{ fontWeight: '700', fontSize: '16px', color: 'var(--ink-strong)' }}>{r.name}</div>
            <div style={{ fontSize: '13px', color: '#64748b' }}>{r.city}</div>
          </div>
          <div style={{ color: '#f59e0b', fontSize: '16px' }}>{'★'.repeat(r.stars)}{'☆'.repeat(5 - r.stars)}</div>
        </div>
        <p style={{ color: '#334155', fontSize: '14px', lineHeight: 1.5, margin: '0 0 12px' }}>"{r.quote}"</p>
        {r.photo && (
          <OptimizedImage src={r.photo} alt="Review" style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', borderRadius: '12px', marginBottom: '12px' }} />
        )}
        <div style={{ fontSize: '12px', color: '#94a3b8', marginBottom: '12px' }}>{new Date(r.created_at).toLocaleString()}</div>
        {r.status === 'pending' && (
          <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
            <button onClick={() => handleAction(r.id, 'approve')} style={{ flex: 1, padding: '10px', borderRadius: '12px', background: '#22c55e', color: '#fff', fontWeight: '600', border: 'none', cursor: 'pointer', fontSize: '14px' }}>✓ Approve</button>
            <button onClick={() => handleAction(r.id, 'reject')} style={{ flex: 1, padding: '10px', borderRadius: '12px', background: '#ef4444', color: '#fff', fontWeight: '600', border: 'none', cursor: 'pointer', fontSize: '14px' }}>✕ Reject</button>
          </div>
        )}
        {r.status !== 'pending' && (
          <div style={{ marginBottom: '12px' }}>
            <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', background: r.status === 'approved' ? '#dcfce7' : '#fee2e2', color: r.status === 'approved' ? '#16a34a' : '#dc2626' }}>
              {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
            </span>
          </div>
        )}
        <button onClick={() => handleDelete(r.id)} style={{ width: '100%', padding: '10px', borderRadius: '12px', background: '#f8fafc', color: '#dc2626', fontWeight: '600', border: '1px solid #e2e8f0', cursor: 'pointer', fontSize: '14px' }}>🗑️ Delete Review</button>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9' }}>
      <div style={{ background: 'var(--bg-card)', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ color: '#1e3fd1', fontWeight: 900, fontSize: '24px', fontFamily: '"Plus Jakarta Sans", sans-serif' }}>CASEILY</div>
          <span style={{ fontSize: '14px', color: '#64748b', fontWeight: '500' }}>Admin</span>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button onClick={() => setAdminTab('reviews')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'reviews' ? '#1e3fd1' : 'transparent', color: adminTab === 'reviews' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>Reviews</button>
          <button onClick={() => setAdminTab('insiders')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'insiders' ? '#1e3fd1' : 'transparent', color: adminTab === 'insiders' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>Insiders</button>
          <button onClick={() => setAdminTab('notifications')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'notifications' ? '#1e3fd1' : 'transparent', color: adminTab === 'notifications' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>Notifications</button>
          <button onClick={() => setAdminTab('news')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'news' ? '#1e3fd1' : 'transparent', color: adminTab === 'news' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>News</button>
          <button onClick={() => setAdminTab('vip')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'vip' ? '#1e3fd1' : 'transparent', color: adminTab === 'vip' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>VIP Requests</button>
          <button onClick={() => setAdminTab('users')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'users' ? '#1e3fd1' : 'transparent', color: adminTab === 'users' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>Users</button>
          <button onClick={() => setAdminTab('drops')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'drops' ? '#1e3fd1' : 'transparent', color: adminTab === 'drops' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>Drops</button>
          <button onClick={() => setAdminTab('events')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'events' ? '#1e3fd1' : 'transparent', color: adminTab === 'events' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>Events</button>
          <button onClick={() => setAdminTab('reels')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'reels' ? '#1e3fd1' : 'transparent', color: adminTab === 'reels' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>🎬 Reels</button>
          <button onClick={() => setAdminTab('stories')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'stories' ? '#1e3fd1' : 'transparent', color: adminTab === 'stories' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>✨ Stories</button>
          <button onClick={() => setAdminTab('suggestions')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'suggestions' ? '#1e3fd1' : 'transparent', color: adminTab === 'suggestions' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>💡 Suggestions</button>
          <button onClick={() => setAdminTab('screenings')} style={{ padding: '8px 12px', borderRadius: '10px', background: adminTab === 'screenings' ? '#1e3fd1' : 'transparent', color: adminTab === 'screenings' ? '#fff' : '#64748b', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}>🎥 Screening</button>
          <div style={{ width: '1px', height: '24px', background: '#e2e8f0', margin: '0 4px' }}></div>
          <button onClick={adminTab === 'reviews' ? fetchReviews : adminTab === 'insiders' ? fetchInsiders : adminTab === 'news' ? fetchNews : adminTab === 'vip' ? fetchVipRequests : adminTab === 'drops' ? fetchAdminDrops : adminTab === 'events' ? fetchAdminEvents : adminTab === 'reels' ? fetchAdminReels : adminTab === 'stories' ? fetchAdminStories : adminTab === 'suggestions' ? fetchAdminSuggestions : adminTab === 'screenings' ? fetchAdminScreenings : fetchUsers} style={{ padding: '8px 12px', borderRadius: '10px', background: '#f1f5f9', border: '1px solid #e2e8f0', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#334155' }}>↻ Refresh</button>
          <button onClick={() => { window.location.href = '/' }} style={{ padding: '8px 12px', borderRadius: '10px', background: '#f1f5f9', border: '1px solid #e2e8f0', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#334155' }}>← Site</button>
          <button onClick={handleLogout} style={{ padding: '8px 12px', borderRadius: '10px', background: '#fee2e2', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: '600', color: '#dc2626' }}>Logout</button>
        </div>
      </div>

      <div style={{ maxWidth: '800px', margin: '0 auto', padding: '24px 16px' }}>
        {adminTab === 'reviews' ? (
          loadingReviews ? (
            <p style={{ textAlign: 'center', color: '#64748b', padding: '40px' }}>Loading reviews...</p>
          ) : (
            <>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>Pending Reviews ({pending.length})</h2>
              {pending.length === 0 && <p style={{ color: '#94a3b8', marginBottom: '32px' }}>No pending reviews.</p>}
              <div style={{ display: 'grid', gap: '16px', marginBottom: '40px' }}>
                {pending.map(r => <ReviewCard key={r.id} r={r} />)}
              </div>

              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>Approved ({approved.length})</h2>
              <div style={{ display: 'grid', gap: '16px', marginBottom: '40px' }}>
                {approved.map(r => <ReviewCard key={r.id} r={r} />)}
              </div>

              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>Rejected ({rejected.length})</h2>
              <div style={{ display: 'grid', gap: '16px' }}>
                {rejected.map(r => <ReviewCard key={r.id} r={r} />)}
              </div>
            </>
          )
        ) : adminTab === 'insiders' ? (
          <>
            <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0', marginBottom: '32px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>Create Insider Post</h2>
              <form onSubmit={handleCreateInsider} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <select value={insiderForm.target} onChange={e => setInsiderForm({...insiderForm, target: e.target.value})} style={{ padding: '12px', borderRadius: '12px', border: '1px solid #e2e8f0', background: '#f8fafc', fontWeight: 'bold' }}>
                  <option value="feed">Global Feed</option>
                  <option value="care">Care & Setup Room</option>
                  <option value="addicts">Case Addicts Room</option>
                  <option value="lounge">The Lounge Room</option>
                  <option value="weekend">Weekend Room</option>
                  <option value="green-room">Green Room</option>
                  <option value="memes">Memes Room</option>
                </select>
                <select value={insiderForm.type} onChange={e => setInsiderForm({...insiderForm, type: e.target.value})} style={{ padding: '12px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                  <option value="text">Text Post</option>
                  <option value="image">Image Post</option>
                  <option value="poll">Poll</option>
                </select>
                
                <textarea placeholder={insiderForm.type === 'poll' ? "Poll Question..." : "Post content..."} value={insiderForm.content} onChange={e => setInsiderForm({...insiderForm, content: e.target.value})} rows={3} style={{ padding: '12px', borderRadius: '12px', border: '1px solid #e2e8f0', resize: 'vertical' }} required />
                
                {insiderForm.type === 'poll' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {pollOptions.map((opt, idx) => (
                      <input key={idx} type="text" placeholder={`Option ${idx + 1}`} value={opt} onChange={e => {
                        const newOpts = [...pollOptions];
                        newOpts[idx] = e.target.value;
                        setPollOptions(newOpts);
                      }} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                    ))}
                    {pollOptions.length < 10 && (
                      <button type="button" onClick={() => setPollOptions([...pollOptions, ''])} style={{ padding: '8px', background: '#f1f5f9', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>+ Add Option</button>
                    )}
                  </div>
                )}

                {(insiderForm.type === 'image' || insiderForm.type === 'text') && (
                  <input type="file" accept="image/*" multiple onChange={e => setInsiderPhotos(e.target.files)} style={{ padding: '8px' }} />
                )}
                
                <button type="submit" style={{ padding: '12px', borderRadius: '12px', background: '#1e3fd1', color: '#fff', fontWeight: '700', border: 'none', cursor: 'pointer' }}>Create Post</button>
              </form>
            </div>

            <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>Active Posts ({insiders.length})</h2>
            {loadingInsiders ? <p>Loading...</p> : (
              <div style={{ display: 'grid', gap: '16px' }}>
                {insiders.map(post => (
                  <div key={post.id} style={{ background: 'var(--bg-card)', padding: '20px', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', gap: '8px', flexWrap: 'wrap' }}>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>
                        <strong style={{ color: '#0f172a' }}>{post.author || 'Caseily Member'}</strong> • {new Date(post.created_at).toLocaleString()} • {post.type.toUpperCase()}
                      </div>
                      <button onClick={() => handleDeleteInsider(post.id)} style={{ padding: '6px 12px', borderRadius: '8px', background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: '700' }}>Delete Post</button>
                    </div>
                    {post.type === 'text' ? (
                      <p style={{ margin: '0 0 12px 0', fontSize: '18px', fontWeight: '600', color: 'var(--ink-strong)', wordBreak: 'break-word' }}>{post.content}</p>
                    ) : (
                      <p style={{ margin: '0 0 12px 0', fontSize: '15px' }}>{post.content}</p>
                    )}
                    {post.images && post.images.length > 0 && (
                      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '12px' }}>
                        {post.images.map((img, idx) => (
                          <img key={idx} src={`${API_URL}/uploads/${img}`} alt="Post" style={{ width: '100%', maxWidth: '200px', maxHeight: '200px', objectFit: 'cover', borderRadius: '12px' }} />
                        ))}
                      </div>
                    )}
                    {Array.isArray(post.comments) && post.comments.length > 0 && (
                      <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div style={{ fontSize: '11.5px', fontWeight: '700', color: '#64748b', textTransform: 'uppercase' }}>Comments ({post.comments.length})</div>
                        {post.comments.map((c) => (
                          <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', background: '#f8fafc', padding: '8px 10px', borderRadius: '10px' }}>
                            <div style={{ fontSize: '13px', color: '#0f172a', minWidth: 0 }}>
                              <strong>{c.author || 'Guest'}:</strong> {c.text}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteInsiderComment(post.id, c.id)}
                              style={{ padding: '4px 8px', borderRadius: '6px', background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer', fontSize: '11px', fontWeight: '700', flexShrink: 0 }}
                            >
                              Delete
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : adminTab === 'notifications' ? (
          <>
            <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0', marginBottom: '32px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>Broadcast Notification</h2>
              <form onSubmit={handleCreateNotification} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <input type="text" placeholder="Notification Title (e.g. Flash Drop Live)" value={notifForm.title || ''} onChange={e => setNotifForm(f => ({ ...f, title: e.target.value }))} style={{ padding: '12px', borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                <input type="text" placeholder="Enter notification preview message..." value={notifForm.text} onChange={e => setNotifForm(f => ({ ...f, text: e.target.value }))} style={{ padding: '12px', borderRadius: '12px', border: '1px solid #e2e8f0' }} required />
                <button type="submit" style={{ padding: '12px', borderRadius: '12px', background: '#1e3fd1', color: '#fff', fontWeight: '700', border: 'none', cursor: 'pointer' }}>Send Notification</button>
              </form>
            </div>

            <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>Active Notifications ({adminNotifications.length})</h2>
            {loadingNotifications ? <p>Loading...</p> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {adminNotifications.map(n => (
                  <div key={n.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px', background: '#f8fafc' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: '800', color: '#0f172a' }}>{n.icon || '🔔'} {n.title || 'Notification'}</div>
                      <p style={{ margin: '2px 0 0', fontSize: '13.5px', color: '#334155' }}>{n.text}</p>
                      <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>{n.category || 'broadcast'} • {formatIosTimeAgo(n.created_at)}</div>
                    </div>
                    <button onClick={() => handleDeleteNotification(n.id)} style={{ padding: '6px 12px', background: '#fee2e2', color: '#ef4444', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600', flexShrink: 0 }}>Delete</button>
                  </div>
                ))}
                {adminNotifications.length === 0 && <p style={{ color: '#64748b', fontSize: '14px', textAlign: 'center', padding: '20px' }}>No active notifications.</p>}
              </div>
            )}
          </>
        ) : adminTab === 'news' ? (
          <>
            <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0', marginBottom: '32px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>Publish News & Tips</h2>
              <form onSubmit={handleCreateNews} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <input type="text" placeholder="Article Title" value={newsForm.title} onChange={e => setNewsForm({...newsForm, title: e.target.value})} style={{ padding: '12px', borderRadius: '12px', border: '1px solid #e2e8f0' }} required />
                <div style={{ display: 'flex', gap: '16px' }}>
                  <select value={newsForm.category} onChange={e => setNewsForm({...newsForm, category: e.target.value})} style={{ padding: '12px', borderRadius: '12px', border: '1px solid #e2e8f0', flex: 1 }}>
                    <option value="Tips">Tips</option>
                    <option value="Guide">Guide</option>
                    <option value="Case study">Case study</option>
                    <option value="Updates">Updates</option>
                    <option value="Announcement">Announcement</option>
                  </select>
                  <input type="color" value={newsForm.color} onChange={e => setNewsForm({...newsForm, color: e.target.value})} style={{ padding: '4px', borderRadius: '12px', border: '1px solid #e2e8f0', height: '44px', width: '60px' }} />
                </div>
                <input type="file" accept="image/*" onChange={e => setNewsPhoto(e.target.files[0])} style={{ padding: '8px', border: '1px solid #e2e8f0', borderRadius: '12px' }} />
                <textarea placeholder="Article Content..." value={newsForm.content} onChange={e => setNewsForm({...newsForm, content: e.target.value})} rows={6} style={{ padding: '12px', borderRadius: '12px', border: '1px solid #e2e8f0', resize: 'vertical' }} required />
                <button type="submit" style={{ padding: '12px', borderRadius: '12px', background: '#1e3fd1', color: '#fff', fontWeight: '700', border: 'none', cursor: 'pointer' }}>Publish Article</button>
              </form>
            </div>

            <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>Published Articles ({news.length})</h2>
            {loadingNews ? <p>Loading...</p> : (
              <div style={{ display: 'grid', gap: '16px' }}>
                {news.map(article => (
                  <div key={article.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', background: '#f8fafc' }}>
                    <div>
                      <span style={{ fontSize: '12px', fontWeight: '800', color: article.color, textTransform: 'uppercase' }}>{article.category}</span>
                      <h3 style={{ margin: '4px 0 8px 0', fontSize: '16px', color: 'var(--ink-strong)' }}>{article.title}</h3>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>{new Date(article.created_at).toLocaleString()} • {article.likes} Likes</div>
                    </div>
                    <button onClick={() => handleDeleteNews(article.id)} style={{ padding: '8px 12px', background: '#fee2e2', color: '#ef4444', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}>Delete</button>
                  </div>
                ))}
                {news.length === 0 && <p style={{ color: '#64748b', fontSize: '14px', textAlign: 'center', padding: '20px' }}>No articles published.</p>}
              </div>
            )}
          </>
        ) : adminTab === 'vip' ? (
          <>
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>VIP Access Requests ({vipRequests.length})</h2>
            {loadingVip ? <p>Loading...</p> : (
              <div style={{ display: 'grid', gap: '16px' }}>
                {vipRequests.map(req => (
                  <div key={req.id} style={{ background: 'var(--bg-card)', borderRadius: '16px', padding: '20px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '12px' }}>
                      <div>
                        <div style={{ fontWeight: '800', fontSize: '18px', color: 'var(--ink-strong)' }}>{req.phone}</div>
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>Requested: {new Date(req.created_at).toLocaleString()}</div>
                      </div>
                      <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', background: req.status === 'approved' ? '#dcfce7' : req.status === 'rejected' ? '#fee2e2' : '#fef3c7', color: req.status === 'approved' ? '#16a34a' : req.status === 'rejected' ? '#dc2626' : '#d97706' }}>
                        {req.status.toUpperCase()}
                      </span>
                    </div>
                    {req.status === 'pending' && (
                      <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                        <button onClick={() => handleVipAction(req.id, 'approve')} style={{ flex: 1, padding: '10px', borderRadius: '12px', background: '#22c55e', color: '#fff', fontWeight: '600', border: 'none', cursor: 'pointer', fontSize: '14px' }}>✓ Accept</button>
                        <button onClick={() => handleVipAction(req.id, 'reject')} style={{ flex: 1, padding: '10px', borderRadius: '12px', background: '#ef4444', color: '#fff', fontWeight: '600', border: 'none', cursor: 'pointer', fontSize: '14px' }}>✕ Reject</button>
                      </div>
                    )}
                  </div>
                ))}
                {vipRequests.length === 0 && <p style={{ color: '#64748b', fontSize: '14px', textAlign: 'center', padding: '20px' }}>No requests.</p>}
              </div>
            )}
          </>
        ) : adminTab === 'users' ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', margin: 0 }}>
                Users & Sign-In Approvals ({registeredUsers.length})
              </h2>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12px', fontWeight: '700', padding: '5px 10px', borderRadius: '999px', background: '#fef3c7', color: '#b45309' }}>
                  Pending: {registeredUsers.filter(u => (u.status || 'pending') === 'pending').length}
                </span>
                <span style={{ fontSize: '12px', fontWeight: '700', padding: '5px 10px', borderRadius: '999px', background: '#dcfce7', color: '#15803d' }}>
                  Approved: {registeredUsers.filter(u => u.status === 'approved').length}
                </span>
                <span style={{ fontSize: '12px', fontWeight: '700', padding: '5px 10px', borderRadius: '999px', background: '#fee2e2', color: '#b91c1c' }}>
                  Suspended: {registeredUsers.filter(u => u.status === 'rejected').length}
                </span>
              </div>
            </div>

            {selectedUserActivity && (
              <div style={{ background: '#0f172a', color: '#fff', borderRadius: '18px', padding: '18px', marginBottom: '20px', border: '1px solid rgba(255,255,255,0.14)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.68)', fontWeight: '700', textTransform: 'uppercase' }}>User Activity Log</div>
                    <h3 style={{ margin: '2px 0 0', fontSize: '17px', fontWeight: '800' }}>{selectedUserActivity.name}</h3>
                  </div>
                  <button type="button" onClick={() => setSelectedUserActivity(null)} style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', border: 'none', borderRadius: '999px', padding: '6px 12px', cursor: 'pointer', fontWeight: '700', fontSize: '12px' }}>Close ✕</button>
                </div>
                {loadingUserActivity ? (
                  <p style={{ margin: 0, fontSize: '13px', color: 'rgba(255,255,255,0.75)' }}>Loading user activity...</p>
                ) : (selectedUserActivity.posts || []).length === 0 ? (
                  <p style={{ margin: 0, fontSize: '13px', color: 'rgba(255,255,255,0.75)' }}>No Community Wall posts found for this user.</p>
                ) : (
                  <div style={{ display: 'grid', gap: '10px', maxHeight: '340px', overflowY: 'auto' }}>
                    {selectedUserActivity.posts.map((post) => (
                      <div key={post.id} style={{ background: 'rgba(255,255,255,0.08)', borderRadius: '12px', padding: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.65)', marginBottom: '4px' }}>
                            {post.created_at ? new Date(post.created_at).toLocaleString() : ''} • {String(post.type || 'text').toUpperCase()}
                          </div>
                          <div style={{ fontSize: '13.5px', color: '#fff', wordBreak: 'break-word' }}>{post.content || '(Image / Poll post)'}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteInsider(post.id)}
                          style={{ padding: '6px 10px', borderRadius: '8px', background: '#ef4444', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: '700', flexShrink: 0 }}
                        >
                          Delete Post
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {loadingUsers ? <p>Loading...</p> : (
              <div style={{ display: 'grid', gap: '14px' }}>
                {registeredUsers.map((user, i) => {
                  const status = user.status || 'pending'
                  const badgeStyle = status === 'approved'
                    ? { bg: '#dcfce7', color: '#15803d', label: 'APPROVED' }
                    : status === 'rejected'
                      ? { bg: '#fee2e2', color: '#b91c1c', label: 'SUSPENDED' }
                      : { bg: '#fef3c7', color: '#b45309', label: 'PENDING APPROVAL' }
                  const isBusy = userActionBusy === user.id
                  return (
                    <div key={user.id || i} style={{ background: 'var(--bg-card)', borderRadius: '16px', padding: '18px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: status === 'pending' ? '2px solid #f59e0b' : '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '20px' }}>{user.emoji || '😎'}</span>
                            <span style={{ fontWeight: '800', fontSize: '17px', color: 'var(--ink-strong)' }}>{user.name}</span>
                            {user.username && <span style={{ fontSize: '12.5px', fontWeight: '700', color: '#1e3a8a' }}>@{user.username}</span>}
                            <span style={{ fontSize: '11px', fontWeight: '800', padding: '3px 9px', borderRadius: '999px', background: badgeStyle.bg, color: badgeStyle.color }}>
                              {badgeStyle.label}
                            </span>
                          </div>
                          <div style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '4px' }}>
                            Phone: <strong>{user.phone}</strong>{user.email ? ` • ${user.email}` : ''} • Posts: <strong>{user.posts_count ?? 0}</strong>
                          </div>
                          {(user.phone_brand || user.phone_model || user.location || user.instagram_id) && (
                            <div style={{ fontSize: '12px', color: '#334155', marginTop: '4px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                              {(user.phone_brand || user.phone_model) && <span>📱 {[user.phone_brand, user.phone_model].filter(Boolean).join(' ')}</span>}
                              {user.location && <span>📍 {user.location}</span>}
                              {user.instagram_id && <span>📸 @{user.instagram_id}</span>}
                            </div>
                          )}
                          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                            Joined: {user.created_at ? new Date(user.created_at).toLocaleString() : 'Unknown'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {status !== 'approved' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUserStatus(user.id, 'approved')}
                              style={{ padding: '7px 12px', borderRadius: '9px', background: '#16a34a', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '12.5px', fontWeight: '700' }}
                            >
                              ✓ Approve Sign-In
                            </button>
                          )}
                          {status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUserStatus(user.id, 'rejected')}
                              style={{ padding: '7px 12px', borderRadius: '9px', background: '#f59e0b', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '12.5px', fontWeight: '700' }}
                            >
                              Suspend
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => fetchUserActivity(user)}
                            style={{ padding: '7px 12px', borderRadius: '9px', background: '#172554', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '12.5px', fontWeight: '700' }}
                          >
                            View Activity
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteUserContent(user)}
                            style={{ padding: '7px 12px', borderRadius: '9px', background: '#ffedd5', color: '#c2410c', border: 'none', cursor: 'pointer', fontSize: '12.5px', fontWeight: '700' }}
                          >
                            Wipe Posts & Comments
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteUser(user)}
                            style={{ padding: '7px 12px', borderRadius: '9px', background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer', fontSize: '12.5px', fontWeight: '700' }}
                          >
                            Delete User
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
                {registeredUsers.length === 0 && <p style={{ color: '#64748b', fontSize: '14px', textAlign: 'center', padding: '20px' }}>No registered users.</p>}
              </div>
            )}
          </>
        ) : adminTab === 'drops' ? (
          <>
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>Exclusive Drops</h2>
            <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '20px', marginBottom: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>Create New Drop</h3>
              <form onSubmit={handleDropSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <input type="text" placeholder="Title (e.g. Indian Exclusive)" value={dropForm.title} onChange={e => setDropForm({ ...dropForm, title: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }} required />
                <input type="text" placeholder="Subtitle (e.g. Limited Run)" value={dropForm.subtitle} onChange={e => setDropForm({ ...dropForm, subtitle: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                <input type="text" placeholder="Price (e.g. ₹3,500)" value={dropForm.price} onChange={e => setDropForm({ ...dropForm, price: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                <input type="text" placeholder="Expires Text (e.g. Expires: 11h 23m)" value={dropForm.expires} onChange={e => setDropForm({ ...dropForm, expires: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
                <div style={{ display: 'flex', gap: '12px' }}>
                  <input type="text" placeholder="Expire Badge Color (#fef08a)" value={dropForm.expireColor} onChange={e => setDropForm({ ...dropForm, expireColor: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0', flex: 1 }} />
                  <input type="text" placeholder="Expire Text Color (#854d0e)" value={dropForm.expireText} onChange={e => setDropForm({ ...dropForm, expireText: e.target.value })} style={{ padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0', flex: 1 }} />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
                  <input type="checkbox" checked={dropForm.disabled} onChange={e => setDropForm({ ...dropForm, disabled: e.target.checked })} />
                  Disabled (Grayed out)
                </label>
                <input type="file" accept="image/*" onChange={e => setDropImage(e.target.files[0])} style={{ padding: '10px' }} />
                <button type="submit" style={{ padding: '10px', background: '#1e3fd1', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}>Create Drop</button>
              </form>
            </div>
            
            <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', color: 'var(--ink-strong)' }}>Existing Drops</h3>
            {loadingDrops ? <p>Loading...</p> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {adminDrops.map(d => (
                  <div key={d._id} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                    {d.image && <img src={`${API_URL}/uploads/${d.image}`} alt="drop" style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px' }} />}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: '700', color: 'var(--ink-strong)' }}>{d.title}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>{d.subtitle} • {d.price}</div>
                      {d.expires && <div style={{ fontSize: '12px', marginTop: '4px', display: 'inline-block', padding: '2px 8px', borderRadius: '4px', background: d.expireColor, color: d.expireText }}>{d.expires}</div>}
                    </div>
                    <button onClick={() => handleDropDelete(d._id)} style={{ padding: '6px 12px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' }}>Delete</button>
                  </div>
                ))}
                {adminDrops.length === 0 && <p style={{ color: '#64748b' }}>No drops found.</p>}
              </div>
            )}
          </>
        ) : adminTab === 'events' ? (
          <>
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>Manage Open Mic Stage &amp; Events</h2>

            {/* Open Mic Stage Admin Controls */}
            <div style={{ background: adminStageOpen ? 'linear-gradient(135deg, #064e3b 0%, #0f766e 100%)' : 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: '#fff', padding: '20px', borderRadius: '18px', marginBottom: '22px', boxShadow: '0 8px 22px rgba(15,23,42,0.18)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '20px' }}>🎙️</span>
                  <strong style={{ fontSize: '17px' }}>Open Mic Stage Status</strong>
                  <span style={{ fontSize: '11px', fontWeight: '900', padding: '3px 9px', borderRadius: '999px', background: adminStageOpen ? '#22c55e' : '#ef4444', color: '#fff' }}>
                    {adminStageOpen ? '● OPEN LIVE' : '🔒 CLOSED'}
                  </span>
                </div>
                <p style={{ margin: '6px 0 0', fontSize: '12.5px', color: 'rgba(255,255,255,0.82)' }}>
                  {adminStageOpen ? 'Members can talk, chat & send reactions in Open Stage right now.' : 'Stage is closed by Admin. Only you can open it when ready.'}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={stageToggleBusy}
                  onClick={() => handleToggleAdminStage(!adminStageOpen)}
                  style={{
                    padding: '10px 16px',
                    borderRadius: '999px',
                    background: adminStageOpen ? '#ef4444' : '#22c55e',
                    color: '#fff',
                    border: 'none',
                    fontWeight: '800',
                    fontSize: '13px',
                    cursor: stageToggleBusy ? 'wait' : 'pointer'
                  }}
                >
                  {adminStageOpen ? '🔒 Close Stage' : '🎙️ Open Stage Live'}
                </button>
                <button
                  type="button"
                  onClick={() => handleClearStageChat('general_stage', 'Open Stage')}
                  style={{
                    padding: '10px 14px',
                    borderRadius: '999px',
                    background: 'rgba(255,255,255,0.16)',
                    color: '#fff',
                    border: '1px solid rgba(255,255,255,0.35)',
                    fontWeight: '800',
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  🧹 Clear Open Stage Chat
                </button>
              </div>
            </div>

            <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', marginBottom: '32px' }}>
              <form onSubmit={handleCreateEvent} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <input type="text" placeholder="Event Title" required value={eventForm.title} onChange={e => setEventForm(f => ({...f, title: e.target.value}))} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                <textarea placeholder="Event Description" required value={eventForm.description} onChange={e => setEventForm(f => ({...f, description: e.target.value}))} rows={3} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                <div style={{ display: 'flex', gap: '12px' }}>
                  <input type="date" required value={eventForm.date} onChange={e => setEventForm(f => ({...f, date: e.target.value}))} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', flex: 1 }} />
                  <input type="time" required value={eventForm.time} onChange={e => setEventForm(f => ({...f, time: e.target.value}))} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', flex: 1 }} />
                </div>
                <input type="text" placeholder="Location" required value={eventForm.location} onChange={e => setEventForm(f => ({...f, location: e.target.value}))} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                <input type="text" placeholder="Link/Video URL (optional)" value={eventForm.video_url} onChange={e => setEventForm(f => ({...f, video_url: e.target.value}))} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1' }} />
                <button type="submit" style={{ padding: '12px', borderRadius: '8px', background: '#1e3fd1', color: '#fff', fontWeight: '600', border: 'none', cursor: 'pointer' }}>Create Event</button>
              </form>
            </div>
            {loadingEvents ? <p>Loading events...</p> : (
              <div style={{ display: 'grid', gap: '16px' }}>
                {adminEvents.map(ev => (
                  <div key={ev.id} style={{ background: 'var(--bg-card)', padding: '20px', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <div style={{ fontWeight: '800', fontSize: '18px' }}>{ev.title}</div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button type="button" onClick={() => handleClearStageChat(ev.id, ev.title)} style={{ background: '#f59e0b', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: '700', fontSize: '12px' }}>🧹 Clear Chat</button>
                        <button onClick={() => handleDeleteEvent(ev.id)} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}>Delete</button>
                      </div>
                    </div>
                    <div style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>{ev.date} at {ev.time} • {ev.location}</div>
                    <div style={{ marginTop: '8px' }}>{ev.description}</div>
                  </div>
                ))}
                {adminEvents.length === 0 && <p style={{ color: '#64748b' }}>No live events.</p>}
              </div>
            )}
          </>
        ) : adminTab === 'reels' ? (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', margin: 0 }}>Short-Form Video & Reels</h2>
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>Upload short vertical videos. They will immediately appear on the main page and in the full-screen Reels viewer.</p>
              </div>
            </div>

            {/* Cloudinary Setup Warning Banner */}
            {!import.meta.env.VITE_CLOUDINARY_CLOUD_NAME && (
              <div style={{ padding: '14px 18px', borderRadius: '12px', background: '#fff7ed', border: '1px solid #fed7aa', marginBottom: '20px', fontSize: '13px', color: '#92400e', lineHeight: '1.6' }}>
                <strong>⚠️ Cloudinary not configured — uploads may fail or videos will not persist on Vercel.</strong><br />
                To fix: add <code style={{ background: '#fef3c7', padding: '1px 5px', borderRadius: '4px' }}>CLOUDINARY_CLOUD_NAME</code>, <code style={{ background: '#fef3c7', padding: '1px 5px', borderRadius: '4px' }}>CLOUDINARY_API_KEY</code>, and <code style={{ background: '#fef3c7', padding: '1px 5px', borderRadius: '4px' }}>CLOUDINARY_API_SECRET</code> to <strong>backend/.env</strong> and to your <strong>Vercel environment variables</strong>.<br />
                Then optionally add <code style={{ background: '#fef3c7', padding: '1px 5px', borderRadius: '4px' }}>VITE_CLOUDINARY_CLOUD_NAME</code> and <code style={{ background: '#fef3c7', padding: '1px 5px', borderRadius: '4px' }}>VITE_CLOUDINARY_UPLOAD_PRESET</code> to <strong>frontend/.env</strong> for large-file direct browser uploads.
              </div>
            )}

            {/* Upload Form Card */}
            <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', marginBottom: '32px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: '800', marginBottom: '16px', color: 'var(--ink-strong)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>📤</span> Upload & Publish New Reel
              </h3>

              {reelSuccess && (
                <div style={{ padding: '12px 16px', borderRadius: '10px', background: '#dcfce7', color: '#16a34a', fontSize: '14px', fontWeight: '600', marginBottom: '16px' }}>
                  {reelSuccess}
                </div>
              )}
              {reelError && (
                <div style={{ padding: '12px 16px', borderRadius: '10px', background: '#fee2e2', color: '#dc2626', fontSize: '14px', fontWeight: '600', marginBottom: '16px' }}>
                  ✕ {reelError}
                </div>
              )}

              <form onSubmit={handleCreateReel} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#475569', marginBottom: '8px' }}>
                    Select Short Vertical Video (.mp4, .mov, .webm) *
                  </label>
                  <input
                    id="reel-video-input"
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/*"
                    disabled={uploadingReel}
                    onChange={e => {
                      const file = e.target.files?.[0]
                      setReelVideoFile(file || null)
                      setReelError('')
                    }}
                    style={{ padding: '10px', borderRadius: '8px', border: '1px solid #cbd5e1', width: '100%', boxSizing: 'border-box' }}
                  />

                  {/* Video Selection Preview Card */}
                  {reelVideoFile && reelPreviewUrl && (
                    <div style={{ marginTop: '16px', padding: '14px', background: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', display: 'flex', gap: '16px', alignItems: 'center' }}>
                      <div style={{ width: '90px', height: '160px', borderRadius: '8px', overflow: 'hidden', background: '#0b1120', flexShrink: 0, boxShadow: '0 4px 10px rgba(0,0,0,0.15)' }}>
                        <video
                          src={reelPreviewUrl}
                          controls
                          muted
                          playsInline
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '700', fontSize: '14px', color: '#0f172a' }}>{reelVideoFile.name}</div>
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
                          Size: {(reelVideoFile.size / (1024 * 1024)).toFixed(2)} MB • Format: {reelVideoFile.type || 'video'}
                        </div>
                        <div style={{ marginTop: '10px' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setReelVideoFile(null)
                              setReelPreviewUrl('')
                              const input = document.getElementById('reel-video-input')
                              if (input) input.value = ''
                            }}
                            style={{ padding: '4px 10px', fontSize: '12px', borderRadius: '6px', background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer', fontWeight: '600' }}
                          >
                            ✕ Remove / Pick another
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>
                    Caption / Description *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Unboxing our new Frosted Titanium case 🔥"
                    required
                    disabled={uploadingReel}
                    value={reelCaption}
                    onChange={e => setReelCaption(e.target.value)}
                    style={{ padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', width: '100%', boxSizing: 'border-box' }}
                  />
                </div>

                {/* Upload Progress Bar */}
                {uploadingReel && (
                  <div style={{ padding: '14px', background: '#eff6ff', borderRadius: '10px', border: '1px solid #bfdbfe' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: '700', color: '#1e3fd1', marginBottom: '6px' }}>
                      <span>{uploadStatusText || 'Uploading reel...'}</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#dbeafe', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${uploadProgress}%`, height: '100%', background: '#1e3fd1', transition: 'width 0.2s ease' }} />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={uploadingReel || !reelVideoFile}
                  style={{
                    padding: '14px 20px',
                    borderRadius: '10px',
                    background: (uploadingReel || !reelVideoFile) ? '#94a3b8' : '#1e3fd1',
                    color: '#fff',
                    fontWeight: '700',
                    fontSize: '15px',
                    border: 'none',
                    cursor: (uploadingReel || !reelVideoFile) ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 14px rgba(30, 63, 209, 0.25)'
                  }}
                >
                  {uploadingReel ? `⏳ ${uploadStatusText || 'Publishing Reel...'}` : '🚀 Publish Reel to Main Page & Viewer'}
                </button>
              </form>
            </div>

            {/* Published Reels List */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)', margin: 0 }}>
                Published Reels ({adminReels.length})
              </h3>
              <button
                onClick={fetchAdminReels}
                style={{ padding: '6px 14px', borderRadius: '8px', background: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}
              >
                ↻ Refresh List
              </button>
            </div>

            {loadingReels ? (
              <p style={{ textAlign: 'center', color: '#64748b', padding: '30px' }}>Loading reels...</p>
            ) : adminReels.length === 0 ? (
              <div style={{ background: '#fff', padding: '32px', borderRadius: '16px', textAlign: 'center', color: '#64748b', border: '1px dashed #cbd5e1' }}>
                No reels published yet. Upload your first short video above!
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '22px' }}>
                {adminReels.map(reel => {
                  const isMissing = reel.status === 'missing'
                  const videoUrl = isMissing ? '' : (reel.video_url || (reel.is_local_promo ? `/${reel.video}` : (reel.video?.startsWith('http') ? reel.video : `${API_URL}/uploads/${reel.video}`)))
                  const posterUrl = reel.thumbnail_url || (videoUrl && videoUrl.includes('cloudinary.com') ? videoUrl.replace(/\.[^/.]+$/, '.jpg').replace('/video/upload/', '/video/upload/so_0,f_jpg,q_auto,w_720/') : null)

                  return (
                    <div
                      key={reel.id}
                      style={{
                        background: 'var(--bg-card)',
                        borderRadius: '16px',
                        border: isMissing ? '2px dashed #f59e0b' : '1px solid #e2e8f0',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        boxShadow: '0 4px 14px rgba(0,0,0,0.05)'
                      }}
                    >
                      {/* 9:16 Video Player Card */}
                      <div style={{ position: 'relative', width: '100%', height: '340px', background: '#0b1120' }}>
                        {isMissing ? (
                          <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', textAlign: 'center', color: '#fff' }}>
                            <div style={{ fontSize: '40px', marginBottom: '8px' }}>⚠️</div>
                            <div style={{ fontWeight: '800', color: '#f59e0b', fontSize: '15px', marginBottom: '4px' }}>Video File Missing</div>
                            <div style={{ fontSize: '12px', color: '#94a3b8', maxWidth: '200px', marginBottom: '14px' }}>
                              Original video was not saved in persistent cloud storage.
                            </div>
                            <label style={{
                              padding: '8px 16px',
                              borderRadius: '8px',
                              background: '#f59e0b',
                              color: '#000',
                              fontWeight: '700',
                              fontSize: '12px',
                              cursor: 'pointer',
                              display: 'inline-block'
                            }}>
                              {reuploadingId === reel.id ? 'Uploading...' : '↻ Re-upload Video'}
                              <input
                                type="file"
                                accept="video/*"
                                style={{ display: 'none' }}
                                disabled={reuploadingId === reel.id}
                                onChange={e => {
                                  const file = e.target.files?.[0]
                                  if (file) handleReuploadVideo(reel.id, file)
                                }}
                              />
                            </label>
                          </div>
                        ) : (
                          <video
                            src={videoUrl}
                            poster={posterUrl}
                            controls
                            playsInline
                            preload="metadata"
                            muted
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        )}
                      </div>

                      <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ fontWeight: '700', fontSize: '14px', color: 'var(--ink-strong)', marginBottom: '6px', lineHeight: '1.4' }}>
                            {reel.caption}
                          </div>
                          <div style={{ fontSize: '12px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span>{reel.created_at ? new Date(reel.created_at).toLocaleDateString() : 'Active'}</span>
                            <span>•</span>
                            <span>{reel.likes || 0} likes</span>
                            {isMissing && <span style={{ color: '#f59e0b', fontWeight: '700' }}>(Missing)</span>}
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                          <button
                            onClick={() => {
                              window.history.pushState({}, '', '/reels')
                              setCurrentPath('/reels')
                              window.scrollTo(0, 0)
                            }}
                            style={{
                              flex: 1,
                              padding: '8px',
                              textAlign: 'center',
                              borderRadius: '8px',
                              background: '#f1f5f9',
                              color: '#1e3fd1',
                              fontWeight: '700',
                              fontSize: '13px',
                              border: 'none',
                              cursor: 'pointer'
                            }}
                          >
                            View in Player ↗
                          </button>
                          {!reel.is_local_promo && (
                            <button
                              onClick={() => handleDeleteReel(reel.id)}
                              style={{
                                padding: '8px 14px',
                                borderRadius: '8px',
                                background: '#fee2e2',
                                color: '#dc2626',
                                fontWeight: '700',
                                fontSize: '13px',
                                border: 'none',
                                cursor: 'pointer'
                              }}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        ) : adminTab === 'stories' ? (
          <>
            <div style={{ marginBottom: '18px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', margin: 0 }}>Spotlight Stories</h2>
              <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#64748b' }}>Add new Spotlight story highlights or delete any existing story. Stored securely in MongoDB &amp; cloud/GridFS storage.</p>
            </div>

            <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0', marginBottom: '28px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: '800', margin: '0 0 14px', color: 'var(--ink-strong)' }}>✨ Add New Spotlight Story</h3>
              {storySuccess && (
                <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#dcfce7', color: '#16a34a', fontSize: '13.5px', fontWeight: '700', marginBottom: '12px' }}>
                  {storySuccess}
                </div>
              )}
              {storyError && (
                <div style={{ padding: '10px 14px', borderRadius: '10px', background: '#fee2e2', color: '#dc2626', fontSize: '13.5px', fontWeight: '700', marginBottom: '12px' }}>
                  ✕ {storyError}
                </div>
              )}
              <form onSubmit={handleCreateStory} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: '10px' }}>
                  <input
                    type="text"
                    placeholder="Story Label (e.g. Drop Alerts) *"
                    value={storyForm.label}
                    onChange={e => setStoryForm(f => ({ ...f, label: e.target.value }))}
                    maxLength={60}
                    required
                    style={{ padding: '12px 14px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px' }}
                  />
                  <input
                    type="text"
                    placeholder="Emoji (🔥)"
                    value={storyForm.emoji}
                    onChange={e => setStoryForm(f => ({ ...f, emoji: e.target.value }))}
                    maxLength={8}
                    style={{ padding: '12px 14px', borderRadius: '12px', border: '1px solid #cbd5e1', fontSize: '14px', textAlign: 'center' }}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>Cover Image (optional if using emoji)</label>
                    <input
                      id="admin-story-cover-input"
                      type="file"
                      accept="image/*"
                      onChange={e => setStoryCoverFile(e.target.files?.[0] || null)}
                      style={{ width: '100%', padding: '8px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '13px' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '12.5px', fontWeight: '700', color: '#475569', marginBottom: '6px' }}>Story Slides (Photos / Short Videos)</label>
                    <input
                      id="admin-story-slides-input"
                      type="file"
                      accept="image/*,video/mp4,video/webm,video/quicktime"
                      multiple
                      onChange={e => setStorySlideFiles(e.target.files || [])}
                      style={{ width: '100%', padding: '8px', borderRadius: '10px', border: '1px solid #cbd5e1', boxSizing: 'border-box', fontSize: '13px' }}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={storySubmitting}
                  style={{ padding: '12px 20px', borderRadius: '12px', background: '#1e3fd1', color: '#fff', fontWeight: '800', fontSize: '14.5px', border: 'none', cursor: storySubmitting ? 'not-allowed' : 'pointer', opacity: storySubmitting ? 0.65 : 1 }}
                >
                  {storySubmitting ? 'Publishing Story...' : 'Publish Spotlight Story'}
                </button>
              </form>
            </div>

            <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '14px' }}>
              Active Stories ({adminStories.length})
            </h3>
            {loadingStories ? (
              <p style={{ color: '#64748b' }}>Loading stories...</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '14px' }}>
                {adminStories.map(st => {
                  const coverSrc = resolveStoryMedia(st.cover)
                  const slideCount = Array.isArray(st.stories) ? st.stories.length : 0
                  return (
                    <div key={st.id} style={{ background: 'var(--bg-card)', borderRadius: '16px', padding: '16px', border: '1px solid #e2e8f0', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: '#0f172a', border: '2px solid #3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
                          {coverSrc ? (
                            <img src={coverSrc} alt={st.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <span style={{ fontSize: '24px' }}>{st.emoji || '✨'}</span>
                          )}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontWeight: '800', fontSize: '15px', color: 'var(--ink-strong)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{st.label}</div>
                          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>{slideCount} slide{slideCount === 1 ? '' : 's'}</div>
                        </div>
                      </div>

                      {slideCount > 0 && (
                        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', paddingTop: '4px' }}>
                          {st.stories.map((sl, i) => {
                            const url = resolveStoryMedia(sl)
                            return (
                              <div key={`${st.id}-sl-${i}`} style={{ position: 'relative', width: '50px', height: '70px', borderRadius: '9px', overflow: 'hidden', background: '#0f172a', flexShrink: 0, border: '1px solid #cbd5e1' }}>
                                {isVideoMedia(url) ? (
                                  <video src={url} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                  <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                )}
                                <button
                                  type="button"
                                  title="Delete this slide"
                                  aria-label={`Delete slide ${i + 1}`}
                                  onClick={() => handleDeleteStorySlide(st.id, i)}
                                  style={{
                                    position: 'absolute',
                                    top: '3px',
                                    right: '3px',
                                    width: '18px',
                                    height: '18px',
                                    borderRadius: '50%',
                                    background: 'rgba(220, 38, 38, 0.92)',
                                    color: '#ffffff',
                                    border: '1px solid rgba(255,255,255,0.85)',
                                    fontSize: '10px',
                                    fontWeight: '900',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    padding: 0,
                                    lineHeight: 1,
                                    boxShadow: '0 2px 6px rgba(0,0,0,0.4)'
                                  }}
                                >
                                  ✕
                                </button>
                              </div>
                            )
                          })}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '6px', marginTop: 'auto', flexWrap: 'wrap' }}>
                        <label style={{ flex: 1, minWidth: '86px', textAlign: 'center', padding: '7px 8px', borderRadius: '10px', background: '#eff6ff', color: '#1d4ed8', fontWeight: '700', fontSize: '12px', cursor: 'pointer', border: '1px solid #bfdbfe' }}>
                          + Add Slides
                          <input
                            type="file"
                            accept="image/*,video/mp4,video/webm,video/quicktime"
                            multiple
                            style={{ display: 'none' }}
                            onChange={e => {
                              if (e.target.files?.length) handleAddStorySlides(st.id, e.target.files)
                            }}
                          />
                        </label>
                        <label style={{ flex: 1, minWidth: '86px', textAlign: 'center', padding: '7px 8px', borderRadius: '10px', background: '#f8fafc', color: '#0f172a', fontWeight: '700', fontSize: '12px', cursor: 'pointer', border: '1px solid #cbd5e1' }}>
                          🖼️ Cover
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={e => {
                              if (e.target.files?.[0]) handleUpdateStoryCover(st.id, e.target.files[0])
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => handleDeleteStory(st.id)}
                          style={{ padding: '7px 10px', borderRadius: '10px', background: '#fee2e2', color: '#dc2626', fontWeight: '700', fontSize: '12px', border: 'none', cursor: 'pointer' }}
                        >
                          🗑️ All
                        </button>
                      </div>
                    </div>
                  )
                })}
                {adminStories.length === 0 && <p style={{ color: '#64748b' }}>No active stories. Add one above!</p>}
              </div>
            )}
          </>
        ) : adminTab === 'suggestions' ? (
          <>
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px' }}>
              Suggestion Box Output ({adminSuggestions.length})
            </h2>
            {loadingSuggestions ? (
              <p style={{ color: '#64748b' }}>Loading suggestions...</p>
            ) : (
              <div style={{ display: 'grid', gap: '14px' }}>
                {adminSuggestions.map((s) => (
                  <div key={s.id} style={{ background: 'var(--bg-card)', borderRadius: '16px', padding: '18px', border: '1px solid #e2e8f0', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '8px' }}>
                      <div>
                        <div style={{ fontWeight: '800', fontSize: '16px', color: 'var(--ink-strong)' }}>💡 {s.name || 'Anonymous Member'}</div>
                        {s.contact && <div style={{ fontSize: '13px', color: '#1e3a8a', fontWeight: '600', marginTop: '2px' }}>Contact: {s.contact}</div>}
                        <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                          {s.created_at ? new Date(s.created_at).toLocaleString() : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSuggestion(s.id)}
                        style={{ padding: '6px 12px', borderRadius: '8px', background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: '700' }}
                      >
                        Delete
                      </button>
                    </div>
                    <p style={{ margin: 0, fontSize: '14.5px', lineHeight: 1.55, color: '#0f172a', whiteSpace: 'pre-line', background: '#f8fafc', padding: '12px 14px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
                      {s.message}
                    </p>
                  </div>
                ))}
                {adminSuggestions.length === 0 && (
                  <p style={{ color: '#64748b', fontSize: '14px', textAlign: 'center', padding: '24px' }}>No suggestions submitted yet.</p>
                )}
              </div>
            )}
          </>
        ) : adminTab === 'screenings' ? (
          <>
            <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0', marginBottom: '28px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', margin: '0 0 14px' }}>🎥 Launch Live Video Screening</h2>
              <form onSubmit={handleAdminCreateScreening} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <input type="text" placeholder="Screening Title *" value={screeningForm.title} onChange={e => setScreeningForm(f => ({ ...f, title: e.target.value }))} style={{ padding: '11px 13px', borderRadius: '11px', border: '1px solid #cbd5e1', fontSize: '14px' }} required />
                  <input type="text" placeholder="Host Name (e.g. CASEILYplus+)" value={screeningForm.host_name} onChange={e => setScreeningForm(f => ({ ...f, host_name: e.target.value }))} style={{ padding: '11px 13px', borderRadius: '11px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
                </div>
                <input type="url" placeholder="Video Link (YouTube, Vimeo, Drive, or .mp4 URL) *" value={screeningForm.video_url} onChange={e => setScreeningForm(f => ({ ...f, video_url: e.target.value }))} style={{ padding: '11px 13px', borderRadius: '11px', border: '1px solid #cbd5e1', fontSize: '14px' }} required />
                <input type="text" placeholder="Short description (optional)" value={screeningForm.description} onChange={e => setScreeningForm(f => ({ ...f, description: e.target.value }))} style={{ padding: '11px 13px', borderRadius: '11px', border: '1px solid #cbd5e1', fontSize: '14px' }} />
                <button type="submit" style={{ padding: '12px', borderRadius: '12px', background: '#172554', color: '#fff', fontWeight: '800', border: 'none', cursor: 'pointer', fontSize: '14px' }}>Publish Live Screening</button>
              </form>
            </div>

            <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '12px' }}>Admin Theater Screenings ({adminScreenings.length})</h3>
            {loadingScreenings ? <p style={{ color: '#64748b' }}>Loading screenings...</p> : (
              <div style={{ display: 'grid', gap: '14px' }}>
                {adminScreenings.map(scr => {
                  const st = scr.status || 'pending'
                  const inviteLink = `${window.location.origin}/?screening=${encodeURIComponent(scr.id)}`
                  return (
                    <div key={scr.id} style={{ background: 'var(--bg-card)', borderRadius: '16px', padding: '18px', border: st === 'pending' ? '2px solid #f59e0b' : '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '16px', color: 'var(--ink-strong)' }}>🎬 {scr.title}</strong>
                            <span style={{ fontSize: '11px', fontWeight: '800', padding: '3px 9px', borderRadius: '999px', background: st === 'approved' ? '#dcfce7' : st === 'pending' ? '#fef3c7' : '#fee2e2', color: st === 'approved' ? '#15803d' : st === 'pending' ? '#b45309' : '#b91c1c' }}>
                              {st === 'approved' ? '● LIVE ONGOING' : st.toUpperCase()}
                            </span>
                          </div>
                          <div style={{ fontSize: '12.5px', color: '#64748b', marginTop: '4px' }}>Host: <strong>{scr.host_name}</strong></div>
                          <div style={{ fontSize: '12px', color: '#1e3a8a', wordBreak: 'break-all', marginTop: '4px' }}>{scr.video_url}</div>
                        </div>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {st !== 'approved' ? (
                            <button type="button" onClick={() => handleScreeningStatus(scr.id, 'approved')} style={{ padding: '6px 11px', borderRadius: '8px', background: '#16a34a', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: '700' }}>▶ Go Live</button>
                          ) : (
                            <>
                              <button type="button" onClick={() => { navigator.clipboard?.writeText(inviteLink); alert('Invite link copied!'); }} style={{ padding: '6px 11px', borderRadius: '8px', background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', cursor: 'pointer', fontSize: '12px', fontWeight: '700' }}>🔗 Invite Link</button>
                              <button type="button" onClick={() => handleScreeningStatus(scr.id, 'ended')} style={{ padding: '6px 11px', borderRadius: '8px', background: '#f59e0b', color: '#fff', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: '700' }}>⏹ End</button>
                            </>
                          )}
                          <button type="button" onClick={() => handleDeleteScreening(scr.id)} style={{ padding: '6px 11px', borderRadius: '8px', background: '#fee2e2', color: '#dc2626', border: 'none', cursor: 'pointer', fontSize: '12px', fontWeight: '700' }}>Delete</button>
                        </div>
                      </div>
                      {Array.isArray(scr.comments) && scr.comments.length > 0 && (
                        <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid #f1f5f9', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          {scr.comments.map(c => (
                            <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', background: '#f8fafc', padding: '6px 10px', borderRadius: '8px' }}>
                              <span><strong>{c.author_emoji || ''} {c.author}:</strong> {c.text}</span>
                              <button type="button" onClick={() => handleDeleteScreeningComment(scr.id, c.id)} style={{ background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: '6px', padding: '2px 8px', cursor: 'pointer', fontSize: '11px', fontWeight: '700' }}>Delete</button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
                {adminScreenings.length === 0 && <p style={{ color: '#64748b', textAlign: 'center', padding: '20px' }}>No screenings yet.</p>}
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  )
}

// ═════════════════════════════════════════════════════════════════════════
// APP
// ═════════════════════════════════════════════════════════════════════════

function HappyCustomers() {
  const customers = [
    '/customers/c1.png',
    '/customers/c2.png',
    '/customers/c3.png',
    '/customers/c4.png',
    '/customers/c5.png'
  ];
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % customers.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [customers.length]);

  return (
    <section className="section" style={{ padding: '20px 0', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
      <div style={{ padding: '0 20px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '20px' }}>
        <span style={{fontSize: '24px'}}>😄</span>
        <h2 style={{ fontSize: '24px', fontWeight: '900', margin: 0, background: 'linear-gradient(90deg, #ff8a00, #e52e71)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Caseily Insider
        </h2>
      </div>
      <div style={{ position: 'relative', width: '100%', maxWidth: '350px', margin: '0 auto', aspectRatio: '3/4', borderRadius: '24px', overflow: 'hidden', boxShadow: '0 8px 24px rgba(0,0,0,0.1)' }}>
        {customers.map((src, index) => (
          <img
            key={index}
            src={src}
            alt={`Happy Customer ${index + 1}`}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: index === currentIndex ? 1 : 0,
              transition: 'opacity 0.8s ease-in-out',
              zIndex: index === currentIndex ? 1 : 0
            }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '16px' }}>
        {customers.map((_, index) => (
          <div
            key={index}
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: index === currentIndex ? '#e52e71' : '#e2e8f0',
              transition: 'background-color 0.3s ease'
            }}
          />
        ))}
      </div>
    </section>
  );
}
// ─── COLORFUL REVIEWS DECK (REFERENCE DESIGN & ANIMATED SWIPE) ───
const REVIEW_THEMES = [
  {
    bg: 'linear-gradient(145deg, #9333EA 0%, #6B21A8 100%)', // Vibrant Purple (hero in reference)
    accent: '#C084FC',
    glow: 'rgba(147, 51, 234, 0.45)',
    btnColor: '#6B21A8',
    category: 'Art & Design',
    tag: 'Community Favorite 💜'
  },
  {
    bg: 'linear-gradient(145deg, #0284C7 0%, #0369A1 100%)', // Electric Blue (right peek / course card)
    accent: '#38BDF8',
    glow: 'rgba(2, 132, 199, 0.45)',
    btnColor: '#0369A1',
    category: 'MagSafe & Build',
    tag: 'Top Quality ⚡'
  },
  {
    bg: 'linear-gradient(145deg, #EC4899 0%, #BE185D 100%)', // Hot Pink / Magenta (course card)
    accent: '#F472B6',
    glow: 'rgba(236, 72, 153, 0.45)',
    btnColor: '#BE185D',
    category: 'Fit & Protection',
    tag: 'Super Satisfied 💖'
  },
  {
    bg: 'linear-gradient(145deg, #EA580C 0%, #C2410C 100%)', // Vibrant Tangerine (left peek)
    accent: '#FB923C',
    glow: 'rgba(234, 88, 12, 0.45)',
    btnColor: '#C2410C',
    category: 'Fast Shipping',
    tag: 'Express Delivery 📦'
  },
  {
    bg: 'linear-gradient(145deg, #059669 0%, #047857 100%)', // Emerald Green
    accent: '#34D399',
    glow: 'rgba(5, 150, 105, 0.45)',
    btnColor: '#047857',
    category: 'Premium Quality',
    tag: 'Flawless Finish 🌿'
  },
  {
    bg: 'linear-gradient(145deg, #4F46E5 0%, #3730A3 100%)', // Deep Indigo
    accent: '#818CF8',
    glow: 'rgba(79, 70, 229, 0.45)',
    btnColor: '#3730A3',
    category: 'Verified Purchase',
    tag: 'Highly Recommended ⭐'
  }
];

function ColorfulReviewsDeck({ reviews = [], onSelectReview, onLikeToggle, likedPosts = new Set(), onShowAll }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [filter, setFilter] = useState('all');
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const startXRef = useRef(0);
  const isMouseDownRef = useRef(false);

  const filteredReviews = useMemo(() => {
    if (!reviews || reviews.length === 0) return [];

    if (filter === 'five_star') return reviews.filter(r => r.stars === 5);
    if (filter === 'verified') return reviews.filter(r => r.city || r.name);
    return reviews;
  }, [reviews, filter]);

  const list = filteredReviews.length > 0 ? filteredReviews : reviews;
  const total = list.length;
  const safeIdx = total > 0 ? ((activeIdx % total) + total) % total : 0;

  const next = () => {
    if (total <= 1) return;
    setActiveIdx(prev => (prev + 1) % total);
  };
  const prev = () => {
    if (total <= 1) return;
    setActiveIdx(prev => (prev - 1 + total) % total);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'ArrowRight') next();
      if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [total]);

  // Touch handlers
  const handleTouchStart = (e) => {
    startXRef.current = e.touches[0].clientX;
    setIsDragging(true);
  };
  const handleTouchMove = (e) => {
    if (!isDragging) return;
    const currentX = e.touches[0].clientX;
    setDragX(currentX - startXRef.current);
  };
  const handleTouchEnd = () => {
    if (!isDragging) return;
    if (dragX < -45) next();
    else if (dragX > 45) prev();
    setDragX(0);
    setIsDragging(false);
  };

  // Mouse drag handlers
  const handleMouseDown = (e) => {
    startXRef.current = e.clientX;
    isMouseDownRef.current = true;
    setIsDragging(true);
  };
  const handleMouseMove = (e) => {
    if (!isMouseDownRef.current) return;
    setDragX(e.clientX - startXRef.current);
  };
  const handleMouseUp = () => {
    if (!isMouseDownRef.current) return;
    if (dragX < -45) next();
    else if (dragX > 45) prev();
    setDragX(0);
    isMouseDownRef.current = false;
    setIsDragging(false);
  };
  const handleMouseLeave = () => {
    if (isMouseDownRef.current) {
      if (dragX < -45) next();
      else if (dragX > 45) prev();
      setDragX(0);
      isMouseDownRef.current = false;
      setIsDragging(false);
    }
  };

  if (total === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--ink-muted)' }}>
        <p style={{ fontSize: '18px', fontWeight: '700' }}>No reviews found.</p>
      </div>
    );
  }

  // Pre-calculate the visible cards (previous, next, active)
  const prevIdx = (safeIdx - 1 + total) % total;
  const nextIdx = (safeIdx + 1) % total;

  const visibleCards = total === 1
    ? [{ post: list[safeIdx], index: safeIdx, offset: 0 }]
    : total === 2
    ? [
        { post: list[prevIdx], index: prevIdx, offset: -1 },
        { post: list[safeIdx], index: safeIdx, offset: 0 }
      ]
    : [
        { post: list[prevIdx], index: prevIdx, offset: -1 },
        { post: list[nextIdx], index: nextIdx, offset: 1 },
        { post: list[safeIdx], index: safeIdx, offset: 0 }
      ];

  const activeTheme = REVIEW_THEMES[safeIdx % REVIEW_THEMES.length];

  return (
    <div>
      {/* ─── HEADER ROW ─── */}
      <div className="cw-header-row">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '26px' }}>💬</span>
          <h2 className="cw-title" style={{ background: 'linear-gradient(90deg, #3b82f6, #06b6d4)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            Community Wall
          </h2>
        </div>
        <a className="cw-show-all" onClick={onShowAll}>
          Show all ({reviews.length}) &rarr;
        </a>
      </div>

      {/* ─── CATEGORY CHIPS (REFERENCE STYLE TABS) ─── */}
      <div className="cw-category-chips">
        {[
          { id: 'all', label: 'All Reviews 💬' },
          { id: 'five_star', label: '5-Star Ratings ⭐' },
          { id: 'verified', label: 'Verified Buyers 💎' }
        ].map(chip => (
          <button
            key={chip.id}
            className={`cw-chip ${filter === chip.id ? 'active' : ''}`}
            onClick={() => {
              setFilter(chip.id);
              setActiveIdx(0);
            }}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* ─── STACKED STAGE / HERO CARD DECK ─── */}
      <div
        className="cw-stage-wrapper"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Floating Navigation Arrows */}
        {total > 1 && (
          <>
            <button
              className="cw-nav-arrow prev"
              onClick={(e) => { e.stopPropagation(); prev(); }}
              aria-label="Previous Review"
              title="Previous Review"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>
            <button
              className="cw-nav-arrow next"
              onClick={(e) => { e.stopPropagation(); next(); }}
              aria-label="Next Review"
              title="Next Review"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          </>
        )}

        {/* The Card Stage */}
        <div
          className="cw-stage-container"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        >
          {visibleCards.map(({ post, index, offset }) => {
            const theme = REVIEW_THEMES[index % REVIEW_THEMES.length];
            const isLiked = likedPosts.has(index);

            let transformStyle = '';
            if (offset === 0) {
              transformStyle = isDragging
                ? `translate3d(${dragX}px, 0px, 0px) rotate(${dragX * 0.04}deg) scale(1)`
                : `translate3d(0px, 0px, 0px) rotate(0deg) scale(1)`;
            } else if (offset === -1) {
              transformStyle = isDragging
                ? `translate3d(calc(-20px + ${dragX * 0.35}px), 8px, -30px) scale(${0.92 + (dragX > 0 ? (dragX / 300) * 0.08 : 0)}) rotate(-3.5deg)`
                : `translate3d(-20px, 8px, -30px) scale(0.92) rotate(-3.5deg)`;
            } else if (offset === 1) {
              transformStyle = isDragging
                ? `translate3d(calc(20px + ${dragX * 0.35}px), 8px, -30px) scale(${0.92 - (dragX < 0 ? (dragX / 300) * 0.08 : 0)}) rotate(3.5deg)`
                : `translate3d(20px, 8px, -30px) scale(0.92) rotate(3.5deg)`;
            }

            return (
              <div
                key={`deck-${post.name}-${index}-${offset}`}
                className={`cw-deck-card ${offset === 0 ? 'is-active' : offset === -1 ? 'is-prev' : 'is-next'}`}
                style={{
                  background: theme.bg,
                  boxShadow: offset === 0
                    ? `0 24px 50px -12px ${theme.glow}, 0 12px 24px -6px rgba(0,0,0,0.22)`
                    : `0 12px 30px -10px ${theme.glow}`,
                  transform: transformStyle,
                  transition: 'none',
                  zIndex: offset === 0 ? 10 : 5,
                  opacity: offset === 0 ? 1 : 0.88,
                  cursor: offset === 0 ? (isDragging ? 'grabbing' : 'grab') : 'pointer'
                }}
                onClick={() => {
                  if (offset === -1) { prev(); return; }
                  if (offset === 1) { next(); return; }
                  if (offset === 0) { onSelectReview(post); }
                }}
              >
                {/* Card Top Row */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <img
                        src={`https://ui-avatars.com/api/?name=${encodeURIComponent(post.name)}&background=ffffff&color=${theme.btnColor.replace('#','')}&bold=true`}
                        alt={post.name}
                        style={{ width: '40px', height: '40px', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.7)', objectFit: 'cover' }}
                      />
                      <div>
                        <div style={{ fontWeight: '800', fontSize: '15px', color: '#ffffff', letterSpacing: '-0.3px', lineHeight: 1.2 }}>{post.name}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                          <span className="cw-glass-pill">{post.city || 'Verified Buyer'}</span>
                          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.85)' }}>{post.time}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      className="cw-glass-like-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLikeToggle(index, e);
                      }}
                      title="Like review"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill={isLiked ? "#ff3366" : "none"} stroke={isLiked ? "#ff3366" : "#ffffff"} strokeWidth="2.5">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                      </svg>
                      <span>{post.likes + (isLiked ? 1 : 0)}</span>
                    </button>
                  </div>

                  {/* Rating & Category Pills */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                    <div className="cw-stars-pill">
                      <span style={{ color: '#fbbf24', fontSize: '13px', letterSpacing: '2px' }}>{'★'.repeat(post.stars || 5)}</span>
                      <span style={{ fontSize: '11px', fontWeight: '800', color: '#ffffff' }}>5.0</span>
                    </div>
                    <div className="cw-glass-pill">{theme.tag}</div>
                  </div>

                  {/* Quote Headline */}
                  <div
                    className="cw-card-quote"
                    style={!post.image ? { flex: 1, display: 'flex', alignItems: 'center', fontSize: '18px', lineHeight: 1.45, WebkitLineClamp: 7, margin: '14px 0' } : {}}
                  >
                    "{post.text}"
                  </div>
                </div>

                {/* Center Visual Asset (only if photo uploaded) */}
                {post.image && (
                  <div className="cw-card-img-wrap">
                    <OptimizedImage src={post.image} alt="Customer Case Review" />
                  </div>
                )}

                {/* Card Bottom Bar ("Start watching" style) */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '4px' }}>
                  <button
                    className="cw-action-pill-btn"
                    style={{ color: theme.btnColor }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectReview(post);
                    }}
                  >
                    <span>Read full story</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12"></line>
                      <polyline points="12 5 19 12 12 19"></polyline>
                    </svg>
                  </button>

                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      background: 'rgba(255,255,255,0.2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backdropFilter: 'blur(8px)',
                      border: '1px solid rgba(255,255,255,0.3)',
                      color: '#fff'
                    }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                    </svg>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dots Pagination Track */}
        {total > 1 && (
          <div className="cw-dots-track">
            {list.slice(0, Math.min(8, total)).map((_, i) => (
              <div
                key={i}
                className={`cw-dot ${i === safeIdx ? 'active' : ''}`}
                style={i === safeIdx ? { background: activeTheme.bg } : {}}
                onClick={() => setActiveIdx(i)}
              />
            ))}
          </div>
        )}

        {/* Swipe Hint */}
        <div className="cw-swipe-hint">
          <span>👈</span> Swipe left or right to explore reviews <span>👉</span>
        </div>
      </div>
    </div>
  );
}


function App() {
  // ─── Routing & Swipe Section Navigation ──────────────────────────────────
  const [currentPath, setCurrentPath] = useState(window.location.pathname)
  const [navTransitionDir, setNavTransitionDir] = useState('fade') // 'forward' | 'backward' | 'fade'
  const currentPathRef = useRef(currentPath)
  currentPathRef.current = currentPath
  const swipeBlockRef = useRef(false)
  const swipeStartRef = useRef(null)

  const navigateToTab = (nextPath, { smoothTop = false } = {}) => {
    const TAB_ORDER = ['/', '/reels', '/explore', '/hub', '/profile']
    const prevIdx = TAB_ORDER.indexOf(currentPathRef.current)
    const nextIdx = TAB_ORDER.indexOf(nextPath)
    if (prevIdx !== -1 && nextIdx !== -1 && prevIdx !== nextIdx) {
      setNavTransitionDir(nextIdx > prevIdx ? 'forward' : 'backward')
    } else {
      setNavTransitionDir('fade')
    }
    if (currentPathRef.current !== nextPath) {
      window.history.pushState({}, '', nextPath)
      setCurrentPath(nextPath)
    }
    window.scrollTo({ top: 0, behavior: smoothTop ? 'smooth' : 'auto' })
  }

  const pageTransitionClass =
    navTransitionDir === 'forward'
      ? 'page-enter-forward'
      : navTransitionDir === 'backward'
        ? 'page-enter-backward'
        : 'page-enter-fade'

  useEffect(() => {
    const SWIPE_TABS = ['/', '/reels', '/explore', '/hub', '/profile']

    const isHorizontallyScrollable = (target) => {
      let node = target
      while (node && node !== document.body && node !== document.documentElement) {
        if (node.tagName === 'INPUT' || node.tagName === 'TEXTAREA' || node.tagName === 'SELECT') {
          return true
        }
        if (node.dataset && node.dataset.noTabSwipe) {
          return true
        }
        const style = window.getComputedStyle(node)
        const ox = style.overflowX
        if ((ox === 'auto' || ox === 'scroll') && node.scrollWidth > node.clientWidth + 6) {
          return true
        }
        node = node.parentElement
      }
      return false
    }

    const onTouchStart = (e) => {
      if (swipeBlockRef.current || e.touches.length !== 1) {
        swipeStartRef.current = null
        return
      }
      if (isHorizontallyScrollable(e.target)) {
        swipeStartRef.current = null
        return
      }
      swipeStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        t: Date.now()
      }
    }

    const onTouchEnd = (e) => {
      const start = swipeStartRef.current
      swipeStartRef.current = null
      if (!start || swipeBlockRef.current || e.changedTouches.length !== 1) return

      const idx = SWIPE_TABS.indexOf(currentPathRef.current)
      if (idx === -1) return

      const dx = e.changedTouches[0].clientX - start.x
      const dy = e.changedTouches[0].clientY - start.y
      const dt = Date.now() - start.t

      if (dt > 700 || Math.abs(dx) < 62 || Math.abs(dx) < Math.abs(dy) * 1.4) {
        return
      }

      // Swipe left (dx < 0) -> next tab; Swipe right (dx > 0) -> previous tab
      const nextIdx = dx < 0 ? idx + 1 : idx - 1
      if (nextIdx < 0 || nextIdx >= SWIPE_TABS.length) return

      setNavTransitionDir(dx < 0 ? 'forward' : 'backward')
      const nextPath = SWIPE_TABS[nextIdx]
      window.history.pushState({}, '', nextPath)
      setCurrentPath(nextPath)
      window.scrollTo({ top: 0, behavior: 'auto' })
    }

    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchend', onTouchEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchend', onTouchEnd)
    }
  }, [])
  const [notifications, setNotifications] = useState([])
  const [clearedNotifIds, setClearedNotifIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('caseily_cleared_notif_ids') || '[]')
      return Array.isArray(saved) ? saved : []
    } catch {
      return []
    }
  })
  const clearedNotifSetRef = useRef(new Set(clearedNotifIds))
  useEffect(() => {
    clearedNotifSetRef.current = new Set(clearedNotifIds)
    try {
      localStorage.setItem('caseily_cleared_notif_ids', JSON.stringify(clearedNotifIds.slice(-120)))
    } catch {}
  }, [clearedNotifIds])
  const [showNotifDropdown, setShowNotifDropdown] = useState(false)
  const [hasUnread, setHasUnread] = useState(false)
  const [iosBannerQueue, setIosBannerQueue] = useState([])
  const [activeIosBanner, setActiveIosBanner] = useState(null)
  const [iosBannerClosing, setIosBannerClosing] = useState(false)
  const seenNotifIdsRef = useRef((() => {
    try {
      const saved = JSON.parse(localStorage.getItem('caseily_seen_notif_ids') || '[]')
      return new Set(Array.isArray(saved) ? saved : [])
    } catch {
      return new Set()
    }
  })())
  const initialNotifPollDoneRef = useRef(false)
  const [publicNews, setPublicNews] = useState([])
  const [selectedNews, setSelectedNews] = useState(null)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [roomMessages, setRoomMessages] = useState([])
  const [liveEvents, setLiveEvents] = useState([])
  const [stageOpen, setStageOpen] = useState(false)
  const [stageMessages, setStageMessages] = useState([])
  const [stageMessageInput, setStageMessageInput] = useState('')
  const [stageReactions, setStageReactions] = useState({ '🔥': 0, '❤️': 0, '👏': 0, '🙌': 0, '🎉': 0 })
  const [screenings, setScreenings] = useState([])
  const [selectedScreeningId, setSelectedScreeningId] = useState(() => {
    try {
      const p = new URLSearchParams(window.location.search).get('screening')
      if (p) return p
      if (window.location.pathname.startsWith('/screening/')) {
        return decodeURIComponent(window.location.pathname.replace('/screening/', ''))
      }
    } catch {}
    return null
  })
  const [screeningCommentInput, setScreeningCommentInput] = useState('')
  const [screeningLocked, setScreeningLocked] = useState(false)
  const [screeningSyncNonce, setScreeningSyncNonce] = useState(0)
  const [screeningClockNow, setScreeningClockNow] = useState(() => Date.now())
  const [selectedTheaterSeat, setSelectedTheaterSeat] = useState('B4')
  const screeningVideoRef = useRef(null)
  const screeningJoinAtRef = useRef({ id: null, nonce: -1, offsetSec: 0 })
  const [messageInput, setMessageInput] = useState('')
  const [roomMemberships, setRoomMemberships] = useState(() => {
    try {
      const saved = localStorage.getItem('caseily_room_memberships');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  })
  const notifRef = useRef(null)
  
  const [currentUser, setCurrentUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('caseily_user')) || null; }
    catch { return null; }
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showResaleModal, setShowResaleModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'signup'
  const [authForm, setAuthForm] = useState({
    name: '',
    phone: '',
    password: '',
    emoji: '😎',
    username: '',
    email: '',
    phone_brand: '',
    phone_model: '',
    location: '',
    instagram_id: ''
  });
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [usernameStatus, setUsernameStatus] = useState({ checking: false, checkedFor: '', available: true, valid: true, reason: '' });
  const [profileEditError, setProfileEditError] = useState('');
  const [profileDevices, setProfileDevices] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('caseily_profile_devices'));
      return Array.isArray(saved) && saved.length > 0 ? saved : ['iPhone 16 Pro Max', 'Apple Watch Ultra', 'AirPods Pro'];
    } catch {
      return ['iPhone 16 Pro Max', 'Apple Watch Ultra', 'AirPods Pro'];
    }
  });
  const [activeProfileSheet, setActiveProfileSheet] = useState(null); // null | 'edit' | 'warranty' | 'saved' | 'compare' | 'settings'
  const [profileEditDraft, setProfileEditDraft] = useState({
    name: '',
    username: '',
    emoji: '😎',
    email: '',
    phone_brand: '',
    phone_model: '',
    location: '',
    instagram_id: '',
    devicesText: ''
  });

  // ─── Diwali 2026 Minimal Festive State ─────────────────────────────────
  const [diwaliToast, setDiwaliToast] = useState('');

  const triggerDiwaliToast = (msg) => {
    setDiwaliToast(msg);
    setTimeout(() => setDiwaliToast(''), 3500);
  };

  useEffect(() => {
    if (!showAuthModal || authMode !== 'signup') {
      setUsernameStatus({ checking: false, checkedFor: '', available: true, valid: true, reason: '' });
      return;
    }
    const raw = (authForm.username || '').trim().replace(/^@/, '').toLowerCase();
    if (!raw) {
      setUsernameStatus({ checking: false, checkedFor: '', available: true, valid: true, reason: '' });
      return;
    }
    setUsernameStatus(s => ({ ...s, checking: true }));
    const timer = setTimeout(() => {
      fetch(`${API_URL || ''}/api/auth/check-username?username=${encodeURIComponent(raw)}`)
        .then(r => r.json())
        .then(d => setUsernameStatus({
          checking: false,
          checkedFor: raw,
          available: Boolean(d?.available),
          valid: d?.valid !== false,
          reason: d?.reason || ''
        }))
        .catch(() => setUsernameStatus({ checking: false, checkedFor: raw, available: true, valid: true, reason: '' }));
    }, 320);
    return () => clearTimeout(timer);
  }, [authForm.username, authMode, showAuthModal]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('caseily_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('caseily_user');
    }
  }, [currentUser]);

  // Verify user's sign-in approval against backend so suspended/unapproved users cannot remain signed in
  useEffect(() => {
    if (!currentUser?.phone && !currentUser?.id) return;
    let cancelled = false;
    fetch(`${API_URL || ''}/api/auth/status-check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: currentUser.id, phone: currentUser.phone })
    })
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (!cancelled && data && data.allowed === false) {
          setCurrentUser(null);
          setAuthError('Your account access is pending approval or has been suspended by an admin.');
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [currentPath, currentUser?.id, currentUser?.phone]);

  useEffect(() => {
    localStorage.setItem('caseily_room_memberships', JSON.stringify(roomMemberships));
  }, [roomMemberships]);

  function markNotifIdsSeen(ids) {
    if (!ids || ids.length === 0) return;
    ids.forEach(id => seenNotifIdsRef.current.add(id));
    const trimmed = Array.from(seenNotifIdsRef.current).slice(-80);
    seenNotifIdsRef.current = new Set(trimmed);
    try {
      localStorage.setItem('caseily_seen_notif_ids', JSON.stringify(trimmed));
    } catch {}
  }

  function dismissSingleNotification(notifId) {
    if (!notifId) return
    markNotifIdsSeen([notifId])
    setClearedNotifIds(prev => (prev.includes(notifId) ? prev : [...prev, notifId]))
  }

  function clearAllNotifications() {
    const allIds = notifications.map(n => n.id).filter(Boolean)
    markNotifIdsSeen(allIds)
    setClearedNotifIds(prev => Array.from(new Set([...prev, ...allIds])).slice(-120))
    setHasUnread(false)
  }

  function enqueueIosNotification(notif) {
    if (!notif || !notif.text) return;
    const notifId = notif.id || `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (seenNotifIdsRef.current.has(notifId) || clearedNotifSetRef.current.has(notifId)) return;
    markNotifIdsSeen([notifId]);
    setIosBannerQueue(prev => [...prev, { ...notif, id: notifId }]);
    setHasUnread(true);
  }

  function dismissActiveIosBanner() {
    setIosBannerClosing(true);
    setTimeout(() => {
      setActiveIosBanner(null);
      setIosBannerClosing(false);
    }, 230);
  }

  function openIosBannerTarget(notif) {
    dismissActiveIosBanner();
    const targetRoute = notif?.route || '/';
    if (targetRoute && targetRoute !== currentPath) {
      window.history.pushState({}, '', targetRoute);
      setCurrentPath(targetRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setShowNotifDropdown(false);
    setHasUnread(false);
  }

  useEffect(() => {
    if (activeIosBanner || iosBannerQueue.length === 0) return;
    const [nextBanner, ...rest] = iosBannerQueue;
    setIosBannerQueue(rest);
    setIosBannerClosing(false);
    setActiveIosBanner(nextBanner);
  }, [activeIosBanner, iosBannerQueue]);

  useEffect(() => {
    if (!activeIosBanner) return;
    const timer = setTimeout(() => {
      dismissActiveIosBanner();
    }, 4800);
    return () => clearTimeout(timer);
  }, [activeIosBanner]);

  useEffect(() => {
    let cancelled = false;

    const pullLiveNotifications = () => {
      if (document.visibilityState === 'hidden') return;
      fetch(`${API_URL || ''}/api/notifications`, { cache: 'no-store' })
        .then(res => res.json())
        .then(data => {
          if (cancelled) return;
          const incoming = Array.isArray(data?.notifications) ? data.notifications : [];
          setNotifications(incoming);

          if (!initialNotifPollDoneRef.current) {
            initialNotifPollDoneRef.current = true;
            const unseen = incoming.filter(n => n?.id && !seenNotifIdsRef.current.has(n.id) && !clearedNotifSetRef.current.has(n.id));
            if (unseen.length > 0) {
              // On initial page load, preview the single newest unseen notification like an iPhone lock-screen alert
              const newest = unseen[0];
              markNotifIdsSeen(incoming.map(n => n.id).filter(Boolean).filter(id => id !== newest.id));
              enqueueIosNotification(newest);
            }
            return;
          }

          const freshNotifs = incoming.filter(n => n?.id && !seenNotifIdsRef.current.has(n.id) && !clearedNotifSetRef.current.has(n.id));
          if (freshNotifs.length > 0) {
            // Queue oldest-to-newest so newest arrives last in natural order
            [...freshNotifs].reverse().forEach(n => enqueueIosNotification(n));
          }
        })
        .catch(() => {});
    };

    pullLiveNotifications();
    const interval = setInterval(pullLiveNotifications, 6000);
    window.addEventListener('caseily_notifications_updated', pullLiveNotifications);
    window.addEventListener('focus', pullLiveNotifications);

    fetch(`${API_URL || ''}/api/news`)
      .then(res => res.json())
      .then(data => {
        const news = data.news || [];
        setPublicNews(news);
      })
      .catch(console.error)

    const pullStageState = () => {
      fetch(`${API_URL || ''}/api/stage/status`, { cache: 'no-store' })
        .then(res => res.json())
        .then(d => setStageOpen(Boolean(d?.is_open)))
        .catch(() => {})
    }

    fetch(`${API_URL || ''}/api/events`)
      .then(res => res.json())
      .then(data => setLiveEvents(Array.isArray(data) ? data : []))
      .catch(console.error)

    pullStageState()
    const stagePoll = setInterval(pullStageState, 5000)
    window.addEventListener('caseily_stage_updated', pullStageState)

    fetch(`${API_URL || ''}/api/stories`, { cache: 'no-store' })
      .then(res => res.json())
      .then(data => {
        if (data && (data.seeded || (Array.isArray(data.stories) && data.stories.length > 0))) {
          setSpotlightStories(data.stories || [])
        }
      })
      .catch(console.error)

    return () => {
      cancelled = true;
      clearInterval(interval);
      clearInterval(stagePoll);
      window.removeEventListener('caseily_notifications_updated', pullLiveNotifications);
      window.removeEventListener('caseily_stage_updated', pullStageState);
      window.removeEventListener('focus', pullLiveNotifications);
    };
  }, [currentPath])

  useEffect(() => {
    if (currentPath !== '/screening' && !currentPath.startsWith('/screening/')) return
    setScreeningSyncNonce(n => n + 1)
    setScreeningClockNow(Date.now())
    const timer = setInterval(() => setScreeningClockNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [currentPath])

  useEffect(() => {
    const refreshStories = () => {
      fetch(`${API_URL || ''}/api/stories`, { cache: 'no-store' })
        .then(res => res.json())
        .then(data => {
          if (data && (data.seeded || Array.isArray(data.stories))) {
            setSpotlightStories(data.stories || [])
          }
        })
        .catch(console.error)
    }
    window.addEventListener('caseily_stories_updated', refreshStories)
    return () => window.removeEventListener('caseily_stories_updated', refreshStories)
  }, [])

  useEffect(() => {
    if (currentPath.startsWith('/insider-room/')) {
      const roomId = currentPath.split('/').pop()
      const fetchMsgs = () => {
        fetch(`${API_URL || ''}/api/insiders/rooms/${roomId}/messages`)
          .then(res => res.json())
          .then(data => setRoomMessages(data.messages || []))
          .catch(console.error)
      }
      fetchMsgs()
      const interval = setInterval(fetchMsgs, 5000)
      return () => clearInterval(interval)
    } else {
      setRoomMessages([])
    }
  }, [currentPath])

  useEffect(() => {
    const joinedRooms = Object.keys(roomMemberships).filter(id => roomMemberships[id].joined && !roomMemberships[id].muted);
    if (joinedRooms.length === 0) return;

    let lastCheck = new Date().toISOString();
    const interval = setInterval(() => {
      joinedRooms.forEach(roomId => {
        // Skip fetching if we are currently looking at that room
        if (currentPath === `/insider-room/${roomId}`) return;
        
        fetch(`${API_URL || ''}/api/insiders/rooms/${roomId}/messages`)
          .then(res => res.json())
          .then(data => {
            const msgs = data.messages || [];
            const newMsgs = msgs.filter(m => m.created_at > lastCheck && m.sender_name !== currentUser?.name);
            if (newMsgs.length > 0) {
              const roomName = {
                'care': 'Care, Skins & Installations',
                'addicts': 'Accessory Addicts Anonymous',
                'lounge': 'Late-Night Work & Chill Lounge',
                'weekend': 'Weekend Plans & Getaways',
                'green-room': 'The Green Room / Member Hangout',
                'memes': 'Dumb Meme Dumpster',
                'vault': 'Flash Drop Friday (VIP Vault)'
              }[roomId] || 'a joined room';
              setNotifications(prev => [{ id: Date.now() + roomId, text: `New messages in ${roomName}` }, ...prev]);
              setHasUnread(true);
            }
          })
          .catch(console.error);
      });
      lastCheck = new Date().toISOString();
    }, 10000); // Poll every 10 seconds

    return () => clearInterval(interval);
  }, [roomMemberships, currentPath, currentUser]);

  async function handleAuthSubmit(e) {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    try {
      const endpoint = authMode === 'signup' ? '/signup' : '/login';
      const res = await fetch(`${API_URL || ''}/api/auth${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Authentication failed');
      if (authMode === 'signup' && data.status !== 'approved') {
        setAuthNotice(data.message || 'Account created! Waiting for admin approval before you can log in.');
        setAuthMode('login');
        setAuthForm(f => ({ ...f, name: '', password: '' }));
        window.dispatchEvent(new Event('caseily_notifications_updated'));
        return;
      }
      setCurrentUser(data);
      setShowAuthModal(false);
      setAuthForm({
        name: '', phone: '', password: '', emoji: '😎', username: '', email: '', phone_brand: '', phone_model: '', location: '', instagram_id: ''
      });
      window.dispatchEvent(new Event('caseily_notifications_updated'));
    } catch (err) {
      setAuthError(err.message);
    }
  }

  function handleLogout() {
    setCurrentUser(null);
  }

  async function handleSendMessage(roomId, e) {
    if (e) e.preventDefault()
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    
    if (!messageInput.trim()) return
    
    const formData = new FormData()
    formData.append('text', messageInput)
    formData.append('sender_name', currentUser.name);
    
    setMessageInput('') // Optimistic clear
    try {
      const res = await fetch(`${API_URL || ''}/api/insiders/rooms/${roomId}/messages`, {
        method: 'POST',
        body: formData
      })
      if (res.ok) {
        const data = await res.json()
        setRoomMessages(prev => [...prev, data.message])
      }
    } catch (err) { console.error(err) }
  }

  async function handleDumpMeme(roomId, e) {
    if (!currentUser) {
      setShowAuthModal(true);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,video/*';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const formData = new FormData();
      formData.append('image', file);
      if (currentUser) {
        formData.append('sender_name', currentUser.name);
      }
      
      try {
        const res = await fetch(`${API_URL || ''}/api/insiders/rooms/${roomId}/messages`, {
          method: 'POST',
          body: formData
        });
        if (res.ok) {
          const data = await res.json();
          setRoomMessages(prev => [...prev, data.message]);
        }
      } catch (err) { console.error(err); }
    };
    input.click();
  }

  // Close notification dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifDropdown(false)
      }
    }
    if (showNotifDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('touchstart', handleClickOutside)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [showNotifDropdown])


  useEffect(() => {
    function onPop() { setCurrentPath(window.location.pathname) }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  if (currentPath === '/admin') {
    return (
      <>
        <IosNotificationBanner
          notification={activeIosBanner}
          closing={iosBannerClosing}
          theme="light"
          onDismiss={dismissActiveIosBanner}
          onOpen={openIosBannerTarget}
        />
        <AdminDashboard />
      </>
    )
  }
  // ─── Tracking state ───────────────────────────────────────────────────
  const [trackingNumber, setTrackingNumber] = useState('')
  const [selectedCourier, setSelectedCourier] = useState('')
  const [courierOpen, setCourierOpen] = useState(false)
  const [courierSearch, setCourierSearch] = useState('')
  const [couriers, setCouriers] = useState([{key: '', name: 'Auto-detect / Not sure', country_iso: ''}])
  
  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL || ''}/api/carriers`)
      .then(res => res.json())
      .then(data => {
        if (data.carriers && data.carriers.length > 0) {
          setCouriers([{key: '', name: 'Auto-detect / Not sure', country_iso: ''}, ...data.carriers])
        }
      })
      .catch(err => console.error("Failed to load couriers", err))
  }, [])
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showResults, setShowResults] = useState(false)

  // ─── UI state ─────────────────────────────────────────────────────────
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('caseily-theme') || 'light'
  })

  useEffect(() => {
    localStorage.setItem('caseily-theme', theme)
    document.documentElement.setAttribute('data-theme', theme)
    if (DIWALI_THEME) {
      document.documentElement.classList.add('diwali-active');
    } else {
      document.documentElement.classList.remove('diwali-active');
    }
  }, [theme])
  const [reviewTab, setReviewTab] = useState('b2b')
  const [openFaq, setOpenFaq] = useState(0)
  const [openSupportItem, setOpenSupportItem] = useState(null)
  const [activeSection, setActiveSection] = useState('track')
  const dropdownRef = useRef(null)
  const [shortcutMenuOpen, setShortcutMenuOpen] = useState(false)
  const shortcutRef = useRef(null)
  const [exploreMenuOpen, setExploreMenuOpen] = useState(false)
  const exploreRef = useRef(null)
  const [activeStoryHighlight, setActiveStoryHighlight] = useState(null)
  const [spotlightStories, setSpotlightStories] = useState(HIGHLIGHTS)
  const [activeReelNum, setActiveReelNum] = useState(null)
  const [likedPosts, setLikedPosts] = useState(new Set())
  const [selectedReview, setSelectedReview] = useState(null)
  const [selectedDeal, setSelectedDeal] = useState(null)
  const [backendReels, setBackendReels] = useState([])
  const [siteSearchQuery, setSiteSearchQuery] = useState('')
  const [siteSearchFocused, setSiteSearchFocused] = useState(false)
  const siteSearchRef = useRef(null)
  swipeBlockRef.current = Boolean(activeStoryHighlight || showAuthModal || showResaleModal || activeProfileSheet || siteSearchFocused || showNotifDropdown)

  useEffect(() => {
    function handleClickOutside(e) {
      if (
        siteSearchRef.current &&
        !siteSearchRef.current.contains(e.target) &&
        !e.target.closest('[data-search-toggle]')
      ) {
        setSiteSearchFocused(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const siteSearchCatalogue = [
    { id: 'track', title: 'Track Your Order', desc: 'Live AWB courier status & delivery history', icon: '📦', path: '/track-order', keywords: ['track', 'order', 'awb', 'courier', 'status', 'shipping', 'delivery', 'where'] },
    { id: 'reviews', title: 'Post a Review', desc: 'Rate your case and read community feedback', icon: '⭐', path: '/reviews', keywords: ['review', 'rate', 'feedback', 'stars', 'post', 'comment'] },
    { id: 'community', title: 'Community Wall', desc: 'Create posts, discussions, daily polls and hot takes', icon: '💬', action: () => scrollTo('community-wall'), keywords: ['community', 'wall', 'insiders', 'feed', 'chat', 'poll', 'discussion', 'post', 'create'] },
    { id: 'spotlight', title: 'Spotlight Stories', desc: 'Customer photos, products, and brand stories', icon: '✨', action: () => scrollTo('highlights'), keywords: ['spotlight', 'stories', 'highlights', 'story'] },
    { id: 'reels', title: 'Caseily Reels & Drops', desc: 'Watch durability drop tests and showcases', icon: '🎬', path: '/reels', keywords: ['reels', 'shorts', 'video', 'drops', 'reel', 'watch'] },
    { id: 'cases', title: 'Shop Phone Cases', desc: 'Browse all cases on our WhatsApp Catalog', icon: '📱', url: 'https://wa.me/c/919167788773', keywords: ['case', 'cases', 'silicon', 'cover', 'phone', 'iphone', 'magsafe', 'shop', 'buy', 'models'] },
    { id: 'news', title: 'Techblogs & News', desc: 'Smartphone news, leaks and styling guides', icon: '📰', path: '/news', keywords: ['blog', 'news', 'tech', 'article', 'leaks'] },
    { id: 'creators', title: 'Creators Club', desc: 'Creator design challenges and rewards', icon: '👑', path: '/creators-club', keywords: ['creator', 'creators', 'club', 'design', 'influencer'] },
    { id: 'loyalty', title: 'Loyalty Points', desc: 'Check coin balance and redeem rewards', icon: '🪙', path: '/loyalty-points', keywords: ['loyalty', 'points', 'reward', 'coins', 'cashback'] },
    { id: 'bulk', title: 'Bulk Order / Corporate', desc: 'Custom branding and wholesale gifting', icon: '🏢', path: '/bulk-order', keywords: ['bulk', 'corporate', 'wholesale', 'b2b', 'gift', 'gifting'] },
    { id: 'events', title: 'Events & Open Stage', desc: 'Live community audio stages and events', icon: '🎉', path: '/events', keywords: ['event', 'events', 'stage', 'live', 'talk'] },
    { id: 'welfare', title: 'Social Welfare', desc: 'Caseily environmental and social initiatives', icon: '❤️', path: '/social-welfare', keywords: ['social', 'welfare', 'ngo', 'charity', 'eco', 'green'] }
  ]

  const handleSiteSearchSubmit = (e) => {
    if (e) e.preventDefault()
    const q = siteSearchQuery.trim().toLowerCase()
    if (!q) return
    const matches = siteSearchCatalogue.filter(item => 
      item.title.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q) ||
      item.keywords.some(k => k.includes(q) || q.includes(k))
    )
    if (matches.length > 0) {
      const topMatch = matches[0]
      if (topMatch.path) {
        window.history.pushState({}, '', topMatch.path)
        setCurrentPath(topMatch.path)
        window.scrollTo(0, 0)
      } else if (topMatch.action) {
        topMatch.action()
      } else if (topMatch.url) {
        window.open(topMatch.url, '_blank')
      }
    } else {
      window.open('https://wa.me/c/919167788773', '_blank')
    }
    setSiteSearchFocused(false)
  }
  const handleLikeToggle = (i, e) => {
    e.stopPropagation();
    setLikedPosts(prev => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })
  }

  // ─── Review form state ───────────────────────────────────────────────
  const [reviewForm, setReviewForm] = useState({ name: '', city: '', stars: 0, quote: '' })
  const [reviewPhoto, setReviewPhoto] = useState(null)
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewSuccess, setReviewSuccess] = useState(false)
  const [reviewError, setReviewError] = useState('')

  // ─── Approved reviews from backend ───────────────────────────────────
  const [approvedReviews, setApprovedReviews] = useState([])
  const [insidersPosts, setInsidersPosts] = useState([])
  const [commentInput, setCommentInput] = useState({})
  const [userPostForm, setUserPostForm] = useState({ type: 'text', content: '' })
  const [userPostPhotos, setUserPostPhotos] = useState([])

  // ─── Main Page Create Post & Community Wall state ─────────────────────
  const [createPostExpanded, setCreatePostExpanded] = useState(false)
  const [createPostAuthor, setCreatePostAuthor] = useState('')
  const [createPostContent, setCreatePostContent] = useState('')
  const [createPostFiles, setCreatePostFiles] = useState([])
  const [createPostPreviews, setCreatePostPreviews] = useState([])
  const [createPostSubmitting, setCreatePostSubmitting] = useState(false)
  const [likedWallPosts, setLikedWallPosts] = useState(() => new Set())
  const [openCommentsPostId, setOpenCommentsPostId] = useState(null)
  const [wallCommentAuthor, setWallCommentAuthor] = useState('')
  const [showAllWallPosts, setShowAllWallPosts] = useState(false)
  const [wallToast, setWallToast] = useState('')
  const [suggestionBoxOpen, setSuggestionBoxOpen] = useState(false)
  const [suggestionForm, setSuggestionForm] = useState({ name: '', contact: '', message: '' })
  const [suggestionSubmitting, setSuggestionSubmitting] = useState(false)
  const [hubOfferIdx, setHubOfferIdx] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setHubOfferIdx(i => (i + 1) % 3), 3200)
    return () => clearInterval(t)
  }, [])
  const [sharedPostId, setSharedPostId] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const qPost = params.get('post')
      if (qPost) return qPost
      if (window.location.pathname.startsWith('/post/')) {
        return decodeURIComponent(window.location.pathname.replace('/post/', ''))
      }
    } catch {}
    return null
  })

  const showWallToast = (msg) => {
    setWallToast(msg)
    setTimeout(() => setWallToast(''), 3000)
  }

  const formatWallTime = (dateStr) => {
    if (!dateStr) return 'Recently'
    const date = new Date(dateStr)
    if (isNaN(date.getTime())) return 'Recently'
    const diffMs = Date.now() - date.getTime()
    const mins = Math.floor(diffMs / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins} min${mins === 1 ? '' : 's'} ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs} hr${hrs === 1 ? '' : 's'} ago`
    const days = Math.floor(hrs / 24)
    if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const handleWallPhotoSelect = (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return
    const nextFiles = [...createPostFiles, ...files].slice(0, 6)
    const newPreviews = files.map(f => URL.createObjectURL(f))
    setCreatePostFiles(nextFiles)
    setCreatePostPreviews(prev => [...prev, ...newPreviews].slice(0, 6))
    setCreatePostExpanded(true)
  }

  const handleRemoveWallPhoto = (idx) => {
    setCreatePostFiles(prev => prev.filter((_, i) => i !== idx))
    setCreatePostPreviews(prev => prev.filter((_, i) => i !== idx))
  }

  const handleCreateCommunityPost = async (e) => {
    e.preventDefault()
    if (!createPostContent.trim() && createPostFiles.length === 0) return
    setCreatePostSubmitting(true)
    const authorName = (currentUser?.name || createPostAuthor || 'Caseily Member').trim() || 'Caseily Member'

    try {
      const form = new FormData()
      form.append('author', authorName)
      form.append('post_type', createPostFiles.length > 0 ? 'image' : 'text')
      form.append('content', createPostContent.trim())

      for (const file of createPostFiles) {
        try {
          const compressed = await imageCompression(file, { maxSizeMB: 1, maxWidthOrHeight: 1200, useWebWorker: true })
          form.append('images', compressed, file.name || 'post.jpg')
        } catch {
          form.append('images', file)
        }
      }

      const res = await fetch(`${API_URL}/api/insiders`, {
        method: 'POST',
        body: form
      })
      const data = await res.json()
      if (res.ok && data.post) {
        setInsidersPosts(prev => [data.post, ...prev])
      } else {
        const refreshed = await fetch(`${API_URL}/api/insiders`).then(r => r.json()).catch(() => ({}))
        if (refreshed.posts) setInsidersPosts(refreshed.posts)
      }
      setCreatePostContent('')
      setCreatePostFiles([])
      setCreatePostPreviews([])
      setCreatePostExpanded(false)
      showWallToast('✓ Posted to Community Wall!')
      window.dispatchEvent(new Event('caseily_notifications_updated'))
    } catch (err) {
      console.error('Failed to create post:', err)
      showWallToast('Could not post right now. Please try again.')
    } finally {
      setCreatePostSubmitting(false)
    }
  }

  const handleWallLike = async (postId) => {
    if (likedWallPosts.has(postId)) return
    setLikedWallPosts(prev => new Set(prev).add(postId))
    setInsidersPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: (p.likes || 0) + 1 } : p))
    try {
      await fetch(`${API_URL}/api/insiders/${postId}/like`, { method: 'POST' })
    } catch {}
  }

  const handleWallComment = async (postId) => {
    const text = (commentInput[postId] || '').trim()
    if (!text) return
    const authorName = (currentUser?.name || wallCommentAuthor || 'Guest').trim() || 'Guest'
    const optimisticComment = {
      id: 'temp-' + Date.now(),
      text,
      author: authorName,
      created_at: new Date().toISOString()
    }
    setInsidersPosts(prev => prev.map(p => p.id === postId ? { ...p, comments: [...(p.comments || []), optimisticComment] } : p))
    setCommentInput(prev => ({ ...prev, [postId]: '' }))
    try {
      const res = await fetch(`${API_URL}/api/insiders/${postId}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, author: authorName })
      })
      if (res.ok) {
        const refreshed = await fetch(`${API_URL}/api/insiders`).then(r => r.json()).catch(() => ({}))
        if (refreshed.posts) setInsidersPosts(refreshed.posts)
        window.dispatchEvent(new Event('caseily_notifications_updated'))
      }
    } catch {}
  }

  const handleWallShare = (post) => {
    const shareUrl = `${window.location.origin}/?post=${encodeURIComponent(post.id)}`
    const authorLabel = post.author === 'Admin' ? 'CASEILYplus+' : (post.author || 'Caseily Member')
    const shareText = `${authorLabel} on Caseily Community Wall:\n"${post.content || 'Join this conversation on Caseily!'}"`

    let copied = false
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(() => {})
      copied = true
    } else {
      try {
        const ta = document.createElement('textarea')
        ta.value = shareUrl
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
        copied = true
      } catch {}
    }
    showWallToast(copied ? '✓ Chat link copied!' : '✓ Ready to share!')

    if (navigator.share) {
      navigator.share({ title: `${authorLabel} • Caseily Chat`, text: shareText, url: shareUrl }).catch(() => {})
    }
  }

  const closeSharedPostModal = () => {
    setSharedPostId(null)
    try {
      const url = new URL(window.location.href)
      url.searchParams.delete('post')
      if (url.pathname.startsWith('/post/')) url.pathname = '/'
      window.history.replaceState({}, '', url.pathname + url.search)
    } catch {}
  }

  useEffect(() => {
    const syncSharedFromLocation = () => {
      try {
        const params = new URLSearchParams(window.location.search)
        const qPost = params.get('post')
        if (qPost) {
          setSharedPostId(qPost)
        } else if (window.location.pathname.startsWith('/post/')) {
          setSharedPostId(decodeURIComponent(window.location.pathname.replace('/post/', '')))
        } else {
          setSharedPostId(null)
        }
      } catch {}
    }
    window.addEventListener('popstate', syncSharedFromLocation)
    return () => window.removeEventListener('popstate', syncSharedFromLocation)
  }, [])

  useEffect(() => {
    fetch(`${API_URL}/api/insiders`)
      .then(r => r.json())
      .then(data => setInsidersPosts(data.posts || []))
      .catch(() => {})
  }, [])

  const [drops, setDrops] = useState([])
  useEffect(() => {
    fetch(`${API_URL}/api/reviews/approved?limit=500`)
      .then(r => r.json())
      .then(data => setApprovedReviews(data.reviews || []))
      .catch(() => {})
  }, [])
  
  useEffect(() => {
    fetch(`${API_URL}/api/drops`)
      .then(r => r.json())
      .then(data => {
        const activeDrops = data || [];
        setDrops(activeDrops);
        if (activeDrops.length > 0 && !activeDrops[0].disabled) {
          setNotifications(prev => {
            if (!prev.some(n => n.id === 'drop-notif')) {
              setHasUnread(true);
              return [{ id: 'drop-notif', text: `Exclusive Drop: ${activeDrops[0].title} is live!` }, ...prev];
            }
            return prev;
          });
        }
      })
      .catch(() => {})
  }, [])

  const fetchBackendReels = () => {
    fetch(`${API_URL}/api/reels`, { cache: 'no-store', headers: { 'Cache-Control': 'no-cache' } })
      .then(r => r.json())
      .then(data => {
        const list = Array.isArray(data.reels) ? data.reels : []
        setBackendReels(list.filter(r => r.status !== 'missing'))
      })
      .catch(() => {})
  }

  useEffect(() => {
    fetchBackendReels()
    const onUpdated = () => fetchBackendReels()
    window.addEventListener('caseily_reels_updated', onUpdated)

    // Real-time polling every 10 seconds so new admin uploads appear instantly
    const pollInterval = setInterval(fetchBackendReels, 10000)

    // Re-fetch on tab focus (instant update when user switches back)
    const onFocus = () => fetchBackendReels()
    window.addEventListener('focus', onFocus)

    return () => {
      window.removeEventListener('caseily_reels_updated', onUpdated)
      window.removeEventListener('focus', onFocus)
      clearInterval(pollInterval)
    }
  }, [])

  const resolveVideoUrl = (video, isLocalPromo) => {
    if (!video) return '/promo1.mp4';
    if (isLocalPromo) return `/${video.replace(/^\//, '')}`;
    if (video.startsWith('http://') || video.startsWith('https://')) return video;
    const clean = video.replace(/^\/?(uploads\/)?/, '');
    const base = API_URL || '';
    return `${base}/uploads/${clean}`;
  };

  const sortedBackendReels = [...backendReels]
    .filter(r => r.status !== 'missing')
    .sort((a, b) => {
      if (!a.is_local_promo && b.is_local_promo) return -1;
      if (a.is_local_promo && !b.is_local_promo) return 1;
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });

  const computedAllReels = (sortedBackendReels.length > 0 ? sortedBackendReels : FALLBACK_REELS).map((r, i) => {
    const vUrl = r.video_url || resolveVideoUrl(r.video || r.videoSrc, r.is_local_promo)
    const tUrl = r.thumbnail_url || (vUrl && vUrl.includes('cloudinary.com') ? vUrl.replace(/\.[^/.]+$/, '.jpg').replace('/video/upload/', '/video/upload/so_0,f_jpg,q_auto,w_720/') : null)
    return {
      id: r.id, 
      videoSrc: vUrl,
      thumbnailUrl: tUrl,
      text: r.caption || r.text || 'Caseily Reels', 
      likes: r.likes || 180 + i * 15,
      index: i 
    }
  });

  async function handleReviewSubmit(e) {
    e.preventDefault()
    if (reviewForm.stars === 0) {
      setReviewError('Please select a star rating before submitting.')
      return
    }
    setReviewSubmitting(true)
    setReviewError('')
    try {
      let finalPhoto = reviewPhoto;
      let localPreviewUrl = null;
      if (reviewPhoto) {
        const options = { maxSizeMB: 1, maxWidthOrHeight: 1200, useWebWorker: true };
        finalPhoto = await imageCompression(reviewPhoto, options);
        localPreviewUrl = URL.createObjectURL(finalPhoto);
      }
      
      const optimisticReview = {
        id: 'temp-' + Date.now(),
        name: reviewForm.name,
        city: reviewForm.city,
        stars: reviewForm.stars,
        quote: reviewForm.quote,
        photo: localPreviewUrl || (typeof reviewPhoto === 'string' ? reviewPhoto : null),
        created_at: new Date().toISOString(),
        status: 'approved'
      }
      setApprovedReviews(prev => [optimisticReview, ...prev]);

      const form = new FormData()
      form.append('name', reviewForm.name)
      form.append('city', reviewForm.city)
      form.append('stars', reviewForm.stars)
      form.append('quote', reviewForm.quote)
      if (finalPhoto) form.append('photo', finalPhoto)
      const res = await fetch(`${API_URL}/api/reviews`, { method: 'POST', body: form })
      if (!res.ok) throw new Error('Submission failed')
      setReviewSuccess(true)
      setReviewForm({ name: '', city: '', stars: 0, quote: '' })
      setReviewPhoto(null)
      fetch(`${API_URL}/api/reviews/approved?limit=500`)
        .then(r => r.json())
        .then(data => { if (data.reviews) setApprovedReviews(data.reviews) })
        .catch(() => {})
      setTimeout(() => setReviewSuccess(false), 4000)
    } catch (err) {
      setReviewError(err.message)
      setApprovedReviews(prev => prev.filter(r => !r.id.toString().startsWith('temp-')));
    }
    setReviewSubmitting(false)
  }



  const [currentPromoIndex, setCurrentPromoIndex] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentPromoIndex(prev => (prev + 1) % 2)
    }, 4000)
    return () => clearInterval(timer)
  }, [])


  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setCourierOpen(false)
      }
      if (shortcutRef.current && !shortcutRef.current.contains(e.target)) {
        setShortcutMenuOpen(false)
      }
      if (exploreRef.current && !exploreRef.current.contains(e.target)) {
        setExploreMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // ─── Theme side effect ────────────────────────────────────────────────
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  // ─── Scroll spy for mobile nav ────────────────────────────────────────
  useEffect(() => {
    const sections = ['track', 'utilities', 'explore', 'reviews', 'blog', 'faq']
    function onScroll() {
      for (const id of [...sections].reverse()) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= 120) {
          setActiveSection(id)
          break
        }
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // ─── Tracking handlers ────────────────────────────────────────────────
  async function handleTrack() {
    if (!trackingNumber.trim()) return
    setLoading(true); setError(null); setResult(null); setShowResults(true)
    try {
      let url = `${import.meta.env.VITE_API_URL}/api/track?tracking_number=${encodeURIComponent(trackingNumber.trim())}`
      if (selectedCourier) url += `&carrier_code=${encodeURIComponent(selectedCourier)}`
      const response = await fetch(url)
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}))
        throw new Error(errData.detail || `Server error (${response.status})`)
      }
      setResult(await response.json())
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setTrackingNumber(''); setSelectedCourier(''); setResult(null); setError(null); setShowResults(false)
  }

  function translateToHindi() {
    // Robust way to force Google Translate to Hindi: set the cookie and reload
    document.cookie = 'googtrans=/en/hi; path=/';
    document.cookie = 'googtrans=/en/hi; domain=' + window.location.hostname + '; path=/';
    window.location.reload();
  }

  function scrollTo(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // ─── Derived state ────────────────────────────────────────────────────
  const currentIndex = result?.steps
    ? result.steps.reduce((acc, step, i) => (step.done ? i : acc), -1) : -1

  function getStatusPillClass(tag) {
    const map = { delivered: 'status-delivered', transit: 'status-transit', info: 'status-info', awaiting: 'status-awaiting', exception: 'status-exception', error: 'status-exception', not_found: 'status-exception' }
    return `status-pill ${map[tag] || ''}`
  }

  const isAwaiting = result?.status_tag === 'awaiting'
  const isNotFound = result?.status_tag === 'not_found'
  const isError = result?.status_tag === 'error'
  const hasMessage = !!result?.message
  const filteredCouriers = couriers.filter(c => 
    c.name.toLowerCase().includes(courierSearch.toLowerCase()) || 
    c.key.toLowerCase().includes(courierSearch.toLowerCase())
  )
  const selectedCourierObj = couriers.find(c => c.key === selectedCourier) || couriers[0]
  const courierDisplayText = selectedCourierObj?.key ? selectedCourierObj.name : 'Auto-detect / Not sure'
  const formatReviewDate = (dateStr, seed) => {
    if (dateStr) {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    }
    const now = new Date();
    const daysAgo = (seed % 7) + 1;
    now.setDate(now.getDate() - daysAgo);
    now.setHours(now.getHours() - (seed % 24));
    return now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ', ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  };

  const FALLBACK_REVIEWS = [
    { name: 'Sarah Jenkins', time: 'Oct 27, 2026, 10:15 AM', text: "I was honestly blown away by the quality. The attention to detail is just incredible, and the customer service team was so helpful when I had questions. I've already recommended this to three of my friends. Will definitely be purchasing again soon! The packaging was also totally premium.", image: null, likes: 147, comments: 14, stars: 5 },
    { name: 'Michael Chen', time: 'Oct 21, 2026, 3:40 PM', text: "Best purchase I've made this year. It fits perfectly into my daily workflow and saves me hours of time every single week. The build quality feels solid and durable. Honestly, I can't imagine going back to how I did things before. Worth every penny.", image: null, likes: 98, comments: 8, stars: 5 },
    { name: 'Emily Davis', time: 'Oct 8, 2026, 9:22 AM', text: "Really love the aesthetic and how smooth everything operates. It took me a little bit to get used to the new features, but once I did, it was smooth sailing. The community around this is also amazing. So many helpful tips and tricks shared daily.", image: null, likes: 76, comments: 11, stars: 5 },
    { name: 'David Wilson', time: 'Sep 29, 2026, 6:05 PM', text: "Exceeded all my expectations. The video tutorials were super helpful to get started quickly. I'm seeing immediate results and my team is much happier. Highly recommend giving this a try if you're on the fence.", image: null, likes: 112, comments: 7, stars: 5 },
    { name: 'Priya Sharma', time: 'Oct 24, 2026, 11:30 AM', text: "Absolutely love everything about this! The quality is top-notch and the design is sleek. I've been using it daily and it hasn't let me down once. Customer support was also incredibly responsive when I had a question. 10/10 would recommend to anyone looking for the best.", image: null, likes: 189, comments: 19, stars: 5 },
    { name: 'Rahul Nair', time: 'Oct 15, 2026, 8:00 AM', text: "Caseily delivered well beyond what I expected. The packaging was pristine, and the product itself is just stunning. Shipping was faster than I thought possible. Already planning my next order!", image: null, likes: 64, comments: 5, stars: 5 },
  ];

  const combinedReviews = approvedReviews.length > 0
    ? approvedReviews.map(r => ({
        name: r.name || 'Anonymous',
        time: formatReviewDate(r.created_at, r.quote.length),
        text: r.quote,
        image: r.photo ? (r.photo.startsWith('http') ? r.photo : `${API_URL}/uploads/${r.photo}`) : null,
        likes: (r.quote.length * 7) % 200 + 15,
        comments: (r.quote.length * 3) % 20 + 2,
        stars: r.stars || 5
      }))
    : FALLBACK_REVIEWS;

  const handleSendStageMessage = async (e) => {
    e.preventDefault()
    if (!currentUser) return setShowAuthModal(true)
    if (!stageOpen) {
      showWallToast('🔒 Stage is closed by Admin right now')
      return
    }
    if (!stageMessageInput.trim()) return
    try {
      const res = await fetch(`${API_URL || ''}/api/events/${selectedEvent.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ author: currentUser.name, author_emoji: currentUser.emoji || '😎', content: stageMessageInput })
      })
      if (res.ok) {
        setStageMessageInput('')
        const newMsg = await res.json()
        setStageMessages(prev => [...prev, newMsg])
      } else if (res.status === 403) {
        setStageOpen(false)
        showWallToast('🔒 Stage was closed by Admin')
      }
    } catch (err) { console.error(err) }
  }

  const handleStageReaction = async (emoji) => {
    if (!selectedEvent?.id) return
    setStageReactions(prev => ({ ...prev, [emoji]: (prev[emoji] || 0) + 1 }))
    try {
      const res = await fetch(`${API_URL || ''}/api/events/${selectedEvent.id}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emoji })
      })
      if (res.ok) {
        const data = await res.json()
        if (data?.reactions) setStageReactions(data.reactions)
      }
    } catch {}
  }

  const fetchPublicScreenings = async () => {
    try {
      const res = await fetch(`${API_URL || ''}/api/screenings`, { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        setScreenings(Array.isArray(data?.screenings) ? data.screenings : [])
      }
    } catch {}
  }

  useEffect(() => {
    fetchPublicScreenings()
    const onScreenUpdated = () => fetchPublicScreenings()
    window.addEventListener('caseily_screenings_updated', onScreenUpdated)
    const interval = currentPath === '/screening' || selectedScreeningId ? setInterval(fetchPublicScreenings, 5000) : null
    return () => {
      window.removeEventListener('caseily_screenings_updated', onScreenUpdated)
      if (interval) clearInterval(interval)
    }
  }, [currentPath, selectedScreeningId])

  useEffect(() => {
    if (selectedScreeningId && currentPath !== '/screening' && currentPath !== '/admin') {
      window.history.replaceState({}, '', `/screening?screening=${encodeURIComponent(selectedScreeningId)}`)
      setCurrentPath('/screening')
    }
  }, [selectedScreeningId])

  useEffect(() => {
    if (currentPath !== '/stage-detail' || !selectedEvent?.id) return
    const pullStage = () => {
      fetch(`${API_URL || ''}/api/events/${selectedEvent.id}/messages`).then(r => r.json()).then(d => d?.messages && setStageMessages(d.messages)).catch(() => {})
      fetch(`${API_URL || ''}/api/events/${selectedEvent.id}/reactions`).then(r => r.json()).then(d => d?.reactions && setStageReactions(d.reactions)).catch(() => {})
    }
    pullStage()
    const timer = setInterval(pullStage, 4000)
    return () => clearInterval(timer)
  }, [currentPath, selectedEvent?.id])

  const renderReviewForm = () => {
    return (
      <section id="write-review" style={{ padding: '0 20px', maxWidth: '800px', margin: '20px auto' }}>
        <h2 style={{ margin: '0 0 16px 8px', fontSize: '28px', fontWeight: '900', color: 'var(--ink-strong)', letterSpacing: '-0.5px' }}>Write a review</h2>
        <div style={{ backgroundColor: 'var(--bg-elevated)', borderRadius: '32px', padding: '28px', boxShadow: 'var(--shadow-card)', border: '1px solid var(--border)' }}>
          {reviewSuccess ? (
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎉</div>
              <h3 style={{ fontSize: '22px', fontWeight: '800', color: '#22c55e', marginBottom: '8px' }}>Review submitted successfully!</h3>
              <p style={{ color: 'var(--ink-muted)', fontSize: '15px' }}>Thank you for your feedback. It will appear once approved.</p>
            </div>
          ) : (
            <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="review-form-grid">
                <input
                  type="text" placeholder="Your name *" required
                  value={reviewForm.name} onChange={e => setReviewForm(f => ({ ...f, name: e.target.value }))}
                  style={{ padding: '14px 18px', borderRadius: '16px', border: '1px solid var(--border)', fontSize: '15px', outline: 'none', background: 'var(--bg-default)', color: 'var(--ink-strong)' }}
                />
                <input
                  type="text" placeholder="City (optional)"
                  value={reviewForm.city} onChange={e => setReviewForm(f => ({ ...f, city: e.target.value }))}
                  style={{ padding: '14px 18px', borderRadius: '16px', border: '1px solid var(--border)', fontSize: '15px', outline: 'none', background: 'var(--bg-default)', color: 'var(--ink-strong)' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', color: 'var(--ink)', marginBottom: '8px' }}>Rating</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {[1,2,3,4,5].map(s => (
                    <span key={s} onClick={() => setReviewForm(f => ({ ...f, stars: s }))} style={{ cursor: 'pointer', fontSize: '28px', color: s <= reviewForm.stars ? '#f59e0b' : 'var(--border)', transition: 'transform 0.15s' }}>
                      {s <= reviewForm.stars ? '★' : '☆'}
                    </span>
                  ))}
                </div>
              </div>
              <textarea
                placeholder="Write your review... *" required
                value={reviewForm.quote} onChange={e => setReviewForm(f => ({ ...f, quote: e.target.value }))}
                rows={4}
                style={{ padding: '14px 18px', borderRadius: '16px', border: '1px solid var(--border)', fontSize: '15px', outline: 'none', resize: 'vertical', background: 'var(--bg-default)', color: 'var(--ink-strong)', fontFamily: 'inherit' }}
              />
              <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 18px', borderRadius: '16px', border: '1px dashed var(--ink-muted)', cursor: 'pointer', background: 'var(--bg-default)', color: 'var(--ink-muted)', fontSize: '15px' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline></svg>
                  {reviewPhoto ? reviewPhoto.name : 'Upload product photo (optional)'}
                  <input type="file" accept="image/*" hidden onChange={e => setReviewPhoto(e.target.files[0] || null)} />
                </label>
              </div>
              {reviewError && <p style={{ color: '#ef4444', fontSize: '14px', margin: 0 }}>{reviewError}</p>}
              <button type="submit" disabled={reviewSubmitting} style={{ padding: '16px', borderRadius: '16px', background: '#1e3fd1', color: '#fff', fontSize: '16px', fontWeight: '700', border: 'none', cursor: 'pointer', opacity: reviewSubmitting ? 0.6 : 1 }}>
                {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}
        </div>
      </section>
    )
  }

  const renderCommunityWallCard = (post, i) => {
    const theme = REVIEW_THEMES[i % REVIEW_THEMES.length];
    const isLiked = likedPosts.has(i);
    return (
      <div
        key={i}
        className="cw-card"
        style={{
          background: theme.bg,
          boxShadow: `0 14px 34px -8px ${theme.glow}, 0 6px 16px rgba(0,0,0,0.12)`,
          color: '#ffffff'
        }}
        onClick={() => {
          if (currentPath === '/reviews') {
            setSelectedReview(post);
            window.history.pushState({}, '', '/review-detail');
            setCurrentPath('/review-detail');
            window.scrollTo(0, 0);
          } else {
            window.history.pushState({}, '', '/reviews');
            setCurrentPath('/reviews');
            window.scrollTo(0, 0);
          }
        }}
      >
        <div>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img
                className="cw-avatar"
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(post.name)}&background=ffffff&color=${theme.btnColor.replace('#','')}&bold=true`}
                alt={post.name}
                style={{ width: '38px', height: '38px', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.6)', objectFit: 'cover' }}
              />
              <div>
                <div style={{ fontWeight: '800', fontSize: '15px', color: '#ffffff', letterSpacing: '-0.3px', lineHeight: 1.2 }}>{post.name}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '3px' }}>
                  <span className="cw-glass-pill">{post.city || 'Verified Buyer'}</span>
                  <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.85)' }}>{post.time}</span>
                </div>
              </div>
            </div>

            <button
              className="cw-glass-like-btn"
              onClick={(e) => {
                e.stopPropagation();
                handleLikeToggle(i, e);
              }}
              title="Like review"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill={isLiked ? "#ff3366" : "none"} stroke={isLiked ? "#ff3366" : "#ffffff"} strokeWidth="2.5">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
              </svg>
              <span>{post.likes + (isLiked ? 1 : 0)}</span>
            </button>
          </div>

          {/* Stars & Tag */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <div className="cw-stars-pill">
              <span style={{ color: '#fbbf24', fontSize: '13px', letterSpacing: '2px' }}>{'★'.repeat(post.stars || 5)}</span>
              <span style={{ fontSize: '11px', fontWeight: '800', color: '#ffffff' }}>5.0</span>
            </div>
            <div className="cw-glass-pill">{theme.tag}</div>
          </div>

          {/* Quote */}
          {post.text && (
            <div className="cw-card-quote">
              "{post.text}"
            </div>
          )}
        </div>

        {/* Image (only if user uploaded photo) */}
        {post.image && (
          <div className="cw-card-img-wrap">
            <OptimizedImage src={post.image} alt="Review" />
          </div>
        )}

        {/* Footer */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '14px', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.2)' }}>
          <button
            className="cw-action-pill-btn"
            style={{ color: theme.btnColor }}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedReview(post);
              window.history.pushState({}, '', '/review-detail');
              setCurrentPath('/review-detail');
              window.scrollTo(0, 0);
            }}
          >
            <span>Read full story</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
          <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.85)', fontWeight: '600' }}>Verified Purchase</span>
        </div>
      </div>
    );
  };

  const renderSecondaryRoute = () => {
    if (currentPath === '/review-detail' && selectedReview) {
    const post = selectedReview;
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <main className="main" style={{ paddingTop: '20px', flex: 1, backgroundColor: 'var(--bg-default)' }}>
          <div className="container" style={{ maxWidth: '600px', margin: '0 auto', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
              <button onClick={() => { window.history.pushState({}, '', '/reviews'); setCurrentPath('/reviews'); window.scrollTo(0, 0); }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
              <h2 style={{ margin: 0, fontSize: '24px', fontWeight: '900', color: 'var(--ink-strong)' }}>Review</h2>
            </div>

            <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '28px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', border: '1px solid #f1f5f9' }}>
              {/* User Info */}
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
                <img src={`https://ui-avatars.com/api/?name=${post.name}&background=random&size=64`} alt={post.name} style={{ width: '56px', height: '56px', borderRadius: '50%', marginRight: '16px' }} />
                <div>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)' }}>{post.name}</div>
                  <div style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '2px' }}>{post.time}</div>
                </div>
              </div>

              {/* Full Review Text */}
              <div style={{ fontSize: '16px', lineHeight: 1.7, color: '#334155', marginBottom: post.image ? '20px' : '20px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {post.text}
              </div>

              {/* Review Image */}
              {post.image && (
                <div style={{ borderRadius: '16px', overflow: 'hidden', marginBottom: '20px' }}>
                  <OptimizedImage src={post.image} alt="Review photo" style={{ width: '100%', display: 'block', borderRadius: '16px', objectFit: 'cover' }} />
                </div>
              )}

              {/* Likes */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '16px', borderTop: '1px solid #f1f5f9', color: 'var(--ink-muted)', fontSize: '15px' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                <span style={{ fontWeight: '600' }}>{post.likes} likes</span>
              </div>
            </div>
          </div>
        </main>
      </div>
    )
  }

  if (currentPath === '/deal-detail' && selectedDeal) {
    const isVideo = selectedDeal.num === 1;
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <main className="main" style={{ flex: 1, backgroundColor: 'var(--bg-default)' }}>
          {isVideo ? (
            <div style={{ width: '100%', height: '400px', backgroundColor: '#000', position: 'relative' }}>
              <video src="/deal_of_the_day/video.mp4" autoPlay muted loop playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <button onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/'); window.scrollTo(0,0); }} style={{ position: 'absolute', top: '20px', left: '20px', background: 'rgba(0,0,0,0.5)', border: 'none', borderRadius: '50%', width: '40px', height: '40px', color: '#fff', fontSize: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>&larr;</button>
            </div>
          ) : (
            <div style={{ width: '100%', height: '400px', backgroundColor: '#f1f5f9', position: 'relative' }}>
              <img src={`/deal_of_the_day/img${selectedDeal.num}.jpg`} alt="Deal" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <button onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/'); window.scrollTo(0,0); }} style={{ position: 'absolute', top: '20px', left: '20px', background: 'rgba(255,255,255,0.8)', border: 'none', borderRadius: '50%', width: '40px', height: '40px', color: 'var(--ink-strong)', fontSize: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>&larr;</button>
            </div>
          )}
          <div className="container" style={{ maxWidth: '600px', margin: '0 auto', padding: '24px' }}>
            <h2 style={{ fontSize: '28px', fontWeight: '900', color: 'var(--ink-strong)', marginBottom: '16px' }}>Deal of the Day</h2>
            <p style={{ fontSize: '16px', color: '#475569', lineHeight: 1.6, marginBottom: '32px' }}>
              Get up to 50% off on our premium cases & accessories. This is a limited time offer available only for our community. Upgrade your setup today!
            </p>
            <a href="http://wa.me/c/919167788773" target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#2563eb', color: '#fff', textDecoration: 'none', padding: '16px', borderRadius: '16px', fontSize: '18px', fontWeight: '700', width: '100%', boxSizing: 'border-box' }}>
              Shop Now via WhatsApp
            </a>
          </div>
        </main>
      </div>
    )
  }

  if (currentPath === '/reviews') {
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', paddingBottom: '120px' }}>
        <main className="main" style={{ paddingTop: '16px', flex: 1, backgroundColor: 'var(--bg-default)' }}>
           <div className="container" style={{ maxWidth: '1000px', margin: '0 auto', padding: '16px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
                 <button onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/') }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
                 <h2 style={{ margin: 0, fontSize: '26px', fontWeight: '900', color: 'var(--ink-strong)' }}>Reviews</h2>
              </div>
           </div>

           {/* Phase 1: Selected InsiderFam Highlights First */}
           <div className="container" style={{ maxWidth: '1000px', margin: '8px auto 24px', padding: '0 20px' }}>
              <div style={{ overflow: 'hidden' }}>
                <h3 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '14px', color: 'var(--ink-strong)' }}>InsiderFam</h3>
                <div className="marquee-container" style={{ display: 'flex', width: 'max-content', animation: 'marquee 40s linear infinite' }}>
                  {[...['1.png', '2.png', '3.png', '4.png', '5.png', '6.png', '7.jpg', '8.png', '9.png', '10.png', '11.png', '12.png'], ...['1.png', '2.png', '3.png', '4.png', '5.png', '6.png', '7.jpg', '8.png', '9.png', '10.png', '11.png', '12.png']].map((img, index) => (
                    <div key={`${img}-${index}`} style={{ flexShrink: 0, width: '220px', height: '330px', borderRadius: '16px', overflow: 'hidden', marginRight: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                      <img src={`/insiderfam/${img}`} alt="InsiderFam" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  ))}
                </div>
              </div>
           </div>

           {/* Phase 2: Write a Review right below InsiderFam */}
           {renderReviewForm()}

           {/* Phase 3: Customer Reviews & Unfiltered Feedback */}
           <div className="container" style={{ maxWidth: '1000px', margin: '28px auto 0', padding: '0 20px' }}>
              <div style={{ marginBottom: '40px' }}>
                <h3 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '20px', color: 'var(--ink-strong)' }}>Customer Reviews ({combinedReviews.length})</h3>
                <div className="reviews-page-grid">
                    {combinedReviews.map((post, i) => renderCommunityWallCard(post, i))}
                </div>
              </div>

              <div style={{ marginBottom: '40px' }}>
                <h3 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '16px', color: 'var(--ink-strong)' }}>#UnfilteredFeedback</h3>
                <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '16px', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch', snapType: 'x mandatory' }}>
                  {['1.png', '2.png', '3.png', '4.png', '5.png', '6.png', '7.png', '8.png', '9.png', '10.png', '11.png', '12.png', '13.png', '14.png', '15.png', '16.png', '17.png', '18.png'].map((img, index) => (
                    <div key={`${img}-${index}`} style={{ flexShrink: 0, width: '220px', height: '400px', borderRadius: '16px', overflow: 'hidden', scrollSnapAlign: 'start', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                      <img src={`/ourfamily/${img}`} alt="Our Family" style={{ width: '100%', height: '124%', objectFit: 'cover', objectPosition: 'center', marginTop: '-12%' }} />
                    </div>
                  ))}
                </div>
              </div>
           </div>
        </main>
      </div>
    )
  }

  if (currentPath === '/shop') {
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <main className="main" style={{ paddingTop: '20px', flex: 1, backgroundColor: 'var(--bg-default)' }}>
           <div className="container" style={{ maxWidth: '1000px', margin: '0 auto', padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
                 <button onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/') }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
                 <h2 style={{ margin: 0, fontSize: '28px', fontWeight: '900', color: 'var(--ink-strong)' }}>CaseilyPlus+ Shop</h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '24px' }}>
                <div className="shop-banner-card" style={{ width: '100%', height: '100%', flexDirection: 'column' }}>
                  <div className="shop-banner-image" style={{ backgroundColor: '#f1f5f9', height: '200px' }}>
                    <img src="/class_hero.jpg" alt="Accessories" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </div>
                  <div className="shop-banner-text" style={{ padding: '16px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '900', color: '#000000', lineHeight: 1.2 }}>Accessorize your device...</h3>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#64748b', lineHeight: 1.3 }}>Explore latest Caseily accessories</p>
                  </div>
                </div>
                <div className="shop-banner-card" style={{ width: '100%', height: '100%', flexDirection: 'column' }}>
                  <div className="shop-banner-image" style={{ backgroundColor: '#e6e6e6', height: '200px' }}>
                    <img src="/banner2_image.png" alt="Accessories" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </div>
                  <div className="shop-banner-text" style={{ padding: '16px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '900', color: '#000000', lineHeight: 1.2 }}>Elevate your setup</h3>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#64748b', lineHeight: 1.3 }}>Simplify Connectivity. Boost Productivity.</p>
                  </div>
                </div>

                {/* New Categories */}
                <div className="shop-banner-card" style={{ width: '100%', height: '100%', flexDirection: 'column' }}>
                  <div className="shop-banner-image" style={{ backgroundColor: 'var(--bg-secondary)', height: '200px' }}>
                    <img src="/shop/car_accessories.png" alt="Car Accessories" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="shop-banner-text" style={{ padding: '16px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '900', color: '#000000', lineHeight: 1.2 }}>Car Accessories</h3>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#64748b', lineHeight: 1.3 }}>Mobile Stand | Charger & Cables</p>
                  </div>
                </div>
                <div className="shop-banner-card" style={{ width: '100%', height: '100%', flexDirection: 'column' }}>
                  <div className="shop-banner-image" style={{ backgroundColor: 'var(--bg-secondary)', height: '200px' }}>
                    <img src="/shop/charging_accessories.png" alt="Charging Accessories" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="shop-banner-text" style={{ padding: '16px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '900', color: '#000000', lineHeight: 1.2 }}>Charging Accessories</h3>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#64748b', lineHeight: 1.3 }}>Powerbanks & Travel Chargers</p>
                  </div>
                </div>
                <div className="shop-banner-card" style={{ width: '100%', height: '100%', flexDirection: 'column' }}>
                  <div className="shop-banner-image" style={{ backgroundColor: 'var(--bg-secondary)', height: '200px' }}>
                    <img src="/shop/ipad_accessories.png" alt="iPad Accessories" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="shop-banner-text" style={{ padding: '16px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '900', color: '#000000', lineHeight: 1.2 }}>iPad Accessories</h3>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#64748b', lineHeight: 1.3 }}>iPad Cases | Screen Protectors</p>
                  </div>
                </div>
                <div className="shop-banner-card" style={{ width: '100%', height: '100%', flexDirection: 'column' }}>
                  <div className="shop-banner-image" style={{ backgroundColor: 'var(--bg-secondary)', height: '200px' }}>
                    <img src="/shop/watch_accessories.png" alt="Watch Accessories" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="shop-banner-text" style={{ padding: '16px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '900', color: '#000000', lineHeight: 1.2 }}>Watch Accessories</h3>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#64748b', lineHeight: 1.3 }}>Watch Strap | Screen Guard</p>
                  </div>
                </div>
                <div className="shop-banner-card" style={{ width: '100%', height: '100%', flexDirection: 'column' }}>
                  <div className="shop-banner-image" style={{ backgroundColor: 'var(--bg-secondary)', height: '200px' }}>
                    <img src="/shop/phone_cases.png" alt="Phone Cases" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="shop-banner-text" style={{ padding: '16px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '900', color: '#000000', lineHeight: 1.2 }}>Phone Cases</h3>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#64748b', lineHeight: 1.3 }}>Phone Covers | Lens Protectors</p>
                  </div>
                </div>
                <div className="shop-banner-card" style={{ width: '100%', height: '100%', flexDirection: 'column' }}>
                  <div className="shop-banner-image" style={{ backgroundColor: 'var(--bg-secondary)', height: '200px' }}>
                    <img src="/shop/buds_accessories.png" alt="Buds Accessories" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="shop-banner-text" style={{ padding: '16px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '900', color: '#000000', lineHeight: 1.2 }}>Buds Accessories</h3>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#64748b', lineHeight: 1.3 }}>Protective Buds Case</p>
                  </div>
                </div>
                <div className="shop-banner-card" style={{ width: '100%', height: '100%', flexDirection: 'column' }}>
                  <div className="shop-banner-image" style={{ backgroundColor: 'var(--bg-secondary)', height: '200px' }}>
                    <img src="/shop/laptop_bags.png" alt="Laptop Bags" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="shop-banner-text" style={{ padding: '16px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '900', color: '#000000', lineHeight: 1.2 }}>Laptop Bags</h3>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#64748b', lineHeight: 1.3 }}>Premium Bags For Every Journey</p>
                  </div>
                </div>
                <div className="shop-banner-card" style={{ width: '100%', height: '100%', flexDirection: 'column' }}>
                  <div className="shop-banner-image" style={{ backgroundColor: 'var(--bg-secondary)', height: '200px' }}>
                    <img src="/shop/audio_connectors.png" alt="Audio & Connectors" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="shop-banner-text" style={{ padding: '16px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '900', color: '#000000', lineHeight: 1.2 }}>Audio & Connectors</h3>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#64748b', lineHeight: 1.3 }}>Earphones | Cables | Connectors</p>
                  </div>
                </div>
                <div className="shop-banner-card" style={{ width: '100%', height: '100%', flexDirection: 'column' }}>
                  <div className="shop-banner-image" style={{ backgroundColor: 'var(--bg-secondary)', height: '200px' }}>
                    <img src="/shop/macbook_accessories.png" alt="Macbook Accessories" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div className="shop-banner-text" style={{ padding: '16px' }}>
                    <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '900', color: '#000000', lineHeight: 1.2 }}>MacBook Accessories</h3>
                    <p style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#64748b', lineHeight: 1.3 }}>Protection Case | Keyboard Guard</p>
                  </div>
                </div>

              </div>
            </div>
        </main>
      </div>
    )
  }

  if (currentPath === '/join-rooms') {
    const INSIDER_ROOMS = [
      { name: 'Care, Skins & Installations', emoji: '🛡️', subtitle: 'Screen protector tips, case maintenance, and alignment help', desc: 'Practical troubleshooting, bubble-free installation videos, and cleaning advice that reduces customer support tickets.', id: 'care' },
      { name: 'Accessory Addicts Anonymous', emoji: '💸', subtitle: 'Confess how many cases you own vs. how many you use', desc: 'People post flat-lay shots of their drawer hoard—12 cases, 6 MagSafe wallets, 4 lanyards—and confess why they still felt the urge to buy another one this week.', id: 'addicts' },
      { name: 'Late-Night Work & Chill Lounge', emoji: '🎧', subtitle: 'Lo-fi beats, focus room, and casual after-hours talk', desc: 'A virtual "co-working lobby" where members drop their current Spotify jam or desk view, check in while burning the midnight oil, and chat during work breaks.', id: 'lounge' },
      { name: 'Weekend Plans & Getaways', emoji: '🏖️', subtitle: 'Road trips, chill Sundays, or doing absolutely nothing', desc: 'An easygoing lifestyle room to talk about weekend escapes, good local food spots, or simply bragging about sleeping until noon.', id: 'weekend' },
      { name: 'The Green Room / Member Hangout', emoji: '🛋️', subtitle: 'Casual open mic, say hi, and meet fellow insiders', desc: 'The default lobby of the community. Introduce yourself, drop a reaction, or just lurk and read through the daily chatter.', id: 'green-room' },
      { name: 'Dumb Meme Dumpster', emoji: '🗑️', subtitle: 'Zero context, stolen tech memes, pure brainrot', desc: 'Quick-hit humor room where anyone can dump their favorite tech reels, relatable WhatsApp stickers, or screenshot-worthy internet jokes without explanation.', id: 'memes' },
      { name: 'Flash Drop Friday (VIP Vault)', emoji: '⚡', subtitle: 'Limited drops, mystery discount codes, and quick giveaways', desc: 'Keeps retention high by training members to open the app at a specific weekly hour to catch secret perks or early stock access.', id: 'vault', locked: true },
    ]
    
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-secondary)' }}>
        {/* Header */}
        <header style={{ backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border)', padding: '12px 20px', position: 'sticky', top: 0, zIndex: 10, display: 'flex', alignItems: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <button onClick={() => { window.history.pushState({}, '', '/explore'); setCurrentPath('/explore'); window.scrollTo(0, 0); }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
          <div style={{ flex: 1, textAlign: 'center' }}>
            <span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)' }}>Explore Rooms</span>
          </div>
          <div style={{ width: '24px' }}></div>
        </header>

        <main style={{ flex: 1, maxWidth: '600px', margin: '0 auto', width: '100%', padding: '20px 16px' }}>
          <h2 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '16px', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Available Rooms</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '16px' }}>
            {INSIDER_ROOMS.map((r, i) => (
              <div key={i} onClick={async () => { 
                  if (!r.locked) { 
                    window.history.pushState({}, '', `/insider-room/${r.id}`); 
                    setCurrentPath(`/insider-room/${r.id}`); 
                    window.scrollTo(0, 0); 
                  } else {
                    const phone = window.prompt("Enter your phone number to access or request the VIP Vault:");
                    if (phone && phone.trim() !== "") {
                      try {
                        const checkRes = await fetch(`${API_URL}/api/insiders/vip-check`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ phone: phone.trim() })
                        });
                        const checkData = await checkRes.json();
                        
                        if (checkData.approved) {
                          window.history.pushState({}, '', `/insider-room/${r.id}`); 
                          setCurrentPath(`/insider-room/${r.id}`); 
                          window.scrollTo(0, 0);
                        } else if (checkData.status === "pending") {
                          alert("Your request is still pending. Our member will connect with you shortly.");
                        } else if (checkData.status === "rejected") {
                          alert("Your request for VIP access was not approved at this time.");
                        } else {
                          // Not found, so submit new request
                          const res = await fetch(`${API_URL}/api/insiders/vip-request`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ phone: phone.trim() })
                          });
                          const data = await res.json();
                          if (data.success) {
                            alert("Our member will connect with you shortly");
                          } else {
                            alert("Failed to submit request.");
                          }
                        }
                      } catch (err) {
                        alert("Error connecting to server.");
                      }
                    }
                  } 
                }} style={{ background: 'var(--bg-card)', borderRadius: '16px', padding: '16px', boxShadow: 'var(--shadow-card)', border: '1px solid var(--border)', cursor: 'pointer', transition: 'box-shadow 0.2s ease', opacity: r.locked ? 0.9 : 1 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', gap: '14px' }}>
                    <div style={{ width: '48px', height: '48px', borderRadius: '14px', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', flexShrink: 0 }}>{r.emoji}</div>
                    <div>
                      <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--ink-strong)' }}>{r.name} {r.locked && '🔒'}</div>
                      <div style={{ fontSize: '14px', color: '#64748b', marginTop: '6px', lineHeight: 1.4 }}>{r.subtitle}</div>
                    </div>
                  </div>
                  {!r.locked && <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: '12px' }}><polyline points="9 18 15 12 9 6"></polyline></svg>}
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>
    )
  }

  if (currentPath.startsWith('/insider-room/')) {
    const roomId = currentPath.split('/').pop()
    const roomDetails = {
      'care': { name: 'Care, Skins & Installations', emoji: '🛡️' },
      'addicts': { name: 'Accessory Addicts Anonymous', emoji: '💸' },
      'lounge': { name: 'Late-Night Work & Chill Lounge', emoji: '🎧' },
      'weekend': { name: 'Weekend Plans & Getaways', emoji: '🏖️' },
      'green-room': { name: 'The Green Room / Member Hangout', emoji: '🛋️' },
      'memes': { name: 'Dumb Meme Dumpster', emoji: '🗑️' },
      'vault': { name: 'Flash Drop Friday (VIP Vault)', emoji: '⚡' }
    }
    
    const room = roomDetails[roomId] || { name: 'Room', emoji: '🚪' }
    
    // Custom logic per room
    const isDarkMode = roomId === 'lounge';
    const bgPrimary = isDarkMode ? '#121212' : 'var(--bg-secondary)';
    const bgCard = isDarkMode ? '#1e1e1e' : 'var(--bg-card)';
    const textStrong = isDarkMode ? '#ffffff' : 'var(--ink-strong)';
    const textMuted = isDarkMode ? '#a0a0a0' : 'var(--ink-muted)';
    const borderColor = isDarkMode ? '#333333' : 'var(--border)';

    const isJoined = roomMemberships[roomId]?.joined || false;
    const isMuted = roomMemberships[roomId]?.muted || false;
    
    const handleJoin = () => {
      if (!currentUser) {
        setShowAuthModal(true);
        return;
      }
      setRoomMemberships(prev => ({...prev, [roomId]: {...(prev[roomId] || {}), joined: true}}));
      setNotifications(prev => [{ id: Date.now(), text: `You joined ${room.name}` }, ...prev]);
      setHasUnread(true);
    };
    const handleLeave = () => {
      if(window.confirm('Are you sure you want to leave this room?')) {
        setRoomMemberships(prev => ({...prev, [roomId]: {...(prev[roomId] || {}), joined: false}}));
        setNotifications(prev => [{ id: Date.now(), text: `You left ${room.name}` }, ...prev]);
        setHasUnread(true);
      }
    };
    const handleToggleMute = () => setRoomMemberships(prev => ({...prev, [roomId]: {...(prev[roomId] || {}), muted: !isMuted}}));

    const RoomPoll = ({ msg }) => (
      <div style={{ marginBottom: '16px', width: '100%' }}>
        <p style={{ margin: '0 0 12px 0', fontSize: '15px', fontWeight: '800', color: textStrong }}>{msg.text}</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {msg.poll_options && msg.poll_options.map((opt, idx) => {
            const totalVotes = msg.poll_options.reduce((acc, o) => acc + o.votes, 0);
            const percent = totalVotes === 0 ? 0 : Math.round((opt.votes / totalVotes) * 100);
            return (
              <button key={idx} onClick={async () => {
                try {
                  await fetch(`${API_URL || ''}/api/insiders/rooms/${roomId}/messages/${msg.id}/vote`, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ option_index: idx })
                  });
                  const res = await fetch(`${API_URL || ''}/api/insiders/rooms/${roomId}/messages`);
                  const data = await res.json();
                  setRoomMessages(data.messages);
                } catch (e) {}
              }} style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '8px', padding: '10px', textAlign: 'left', cursor: 'pointer', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: `${percent}%`, background: 'var(--accent)', opacity: 0.2 }}></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', zIndex: 1, color: textStrong, fontWeight: '500', fontSize: '14px' }}>
                  <span>{opt.text}</span><span>{percent}%</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );

    const renderRoomContent = () => {
      switch (roomId) {
        case 'care':
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ background: bgCard, borderRadius: '16px', padding: '16px', border: `1px solid ${borderColor}`, boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '800', margin: '0 0 12px 0', color: textStrong }}>Top Guides</h3>
                <div style={{ display: 'flex', gap: '12px', overflowX: 'auto', paddingBottom: '8px' }}>
                  <a href="https://youtu.be/e7_VjVSBBlg" target="_blank" rel="noreferrer" style={{ width: '120px', flexShrink: 0, height: '80px', borderRadius: '8px', overflow: 'hidden', display: 'block', position: 'relative', textDecoration: 'none' }}>
                    <img src="https://img.youtube.com/vi/e7_VjVSBBlg/hqdefault.jpg" alt="Install Guide" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <div style={{ position: 'absolute', bottom: 4, left: 4, background: 'rgba(0,0,0,0.8)', color: 'white', fontSize: '10px', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>▶ Install Guide</div>
                  </a>
                  <a href="https://youtu.be/e7_VjVSBBlg" target="_blank" rel="noreferrer" style={{ width: '120px', flexShrink: 0, height: '80px', borderRadius: '8px', overflow: 'hidden', display: 'block', position: 'relative', textDecoration: 'none' }}>
                    <img src="https://images.unsplash.com/photo-1601524909162-ae8725290836?q=80&w=300" alt="Case Cleaning" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <div style={{ position: 'absolute', bottom: 4, left: 4, background: 'rgba(0,0,0,0.8)', color: 'white', fontSize: '10px', padding: '2px 6px', borderRadius: '4px', fontWeight: 'bold' }}>▶ Case Cleaning</div>
                  </a>
                </div>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ background: bgCard, borderRadius: '16px', padding: '16px', border: `1px solid ${borderColor}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#3b82f6', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px' }}>S</div>
                    <span style={{ fontSize: '14px', fontWeight: '700', color: textStrong }}>Support Team <span style={{ color: '#22c55e', fontSize: '12px' }}>✓ Verified Advice</span></span>
                  </div>
                  <p style={{ margin: 0, fontSize: '14px', color: textStrong, lineHeight: 1.5 }}>Make sure to use the included microfiber cloth and dust-removal sticker before applying your screen protector!</p>
                </div>
                {roomMessages.map((msg, i) => (
                  <div key={msg.id || i} style={{ background: bgCard, borderRadius: '16px', padding: '16px', border: `1px solid ${borderColor}` }}>
                    {msg.type === 'poll' ? <RoomPoll msg={msg} /> : (
                      <>
                        <p style={{ margin: 0, fontSize: '14px', color: textStrong, lineHeight: 1.5 }}>{msg.text}</p>
                        {msg.image && (msg.image.match(/\.(mp4|mov|webm)$/i) ? <video src={`${API_URL || ''}/uploads/${msg.image}`} controls style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} /> : <img src={`${API_URL || ''}/uploads/${msg.image}`} style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} />)}
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        case 'addicts':
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ height: '160px', borderRadius: '12px', background: 'url(/creators-club/how_it_works.png) center/cover', border: `1px solid ${borderColor}` }}></div>
                <div style={{ height: '160px', borderRadius: '12px', background: 'url(/creators-club/free_product.png) center/cover', border: `1px solid ${borderColor}` }}></div>
              </div>
              <div style={{ background: '#fef2f2', borderRadius: '16px', padding: '16px', border: '1px solid #fecaca' }}>
                <div style={{ fontSize: '14px', fontWeight: '800', color: '#dc2626', marginBottom: '4px' }}>Confession #1042</div>
                <p style={{ margin: 0, fontSize: '15px', color: '#7f1d1d', fontStyle: 'italic' }}>"I just bought my 7th MagSafe wallet because it matched my new shoes... I need help."</p>
              </div>
              {roomMessages.map((msg, i) => (
                <div key={msg.id || i} style={{ background: '#fef2f2', borderRadius: '16px', padding: '16px', border: '1px solid #fecaca' }}>
                  <div style={{ fontSize: '14px', fontWeight: '800', color: '#dc2626', marginBottom: '4px' }}>Confession</div>
                  {msg.type === 'poll' ? <RoomPoll msg={msg} /> : (
                    <>
                      <p style={{ margin: 0, fontSize: '15px', color: '#7f1d1d', fontStyle: 'italic' }}>"{msg.text}"</p>
                      {msg.image && (msg.image.match(/\.(mp4|mov|webm)$/i) ? <video src={`${API_URL || ''}/uploads/${msg.image}`} controls style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} /> : <img src={`${API_URL || ''}/uploads/${msg.image}`} style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} />)}
                    </>
                  )}
                </div>
              ))}
            </div>
          )
        case 'lounge':
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', height: '100%' }}>
              <div style={{ background: 'linear-gradient(90deg, #4c1d95, #7c3aed)', borderRadius: '16px', padding: '16px', color: '#fff', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ fontSize: '24px' }}>🎧</div>
                <div>
                  <div style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', opacity: 0.8 }}>Currently Playing</div>
                  <div style={{ fontSize: '16px', fontWeight: '800' }}>Lo-fi chill beats to focus/study to</div>
                </div>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#3b82f6', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>J</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '13px', color: textMuted, marginBottom: '4px' }}>Jason • <span style={{ color: '#a78bfa' }}>🌙 Burning the midnight oil</span></div>
                    <div style={{ background: bgCard, padding: '12px', borderRadius: '0 12px 12px 12px', color: textStrong, fontSize: '14px' }}>Wrapping up this presentation. Anyone else still up?</div>
                  </div>
                </div>
                {roomMessages.map((msg, i) => (
                  <div key={msg.id || i} style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#10b981', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>U</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '13px', color: textMuted, marginBottom: '4px' }}>User • <span style={{ color: '#a78bfa' }}>🌙 Burning the midnight oil</span></div>
                      <div style={{ background: bgCard, padding: '12px', borderRadius: '0 12px 12px 12px', color: textStrong, fontSize: '14px' }}>
                        {msg.type === 'poll' ? <RoomPoll msg={msg} /> : (
                          <>
                            {msg.text}
                            {msg.image && (msg.image.match(/\.(mp4|mov|webm)$/i) ? <video src={`${API_URL || ''}/uploads/${msg.image}`} controls style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} /> : <img src={`${API_URL || ''}/uploads/${msg.image}`} style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} />)}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        case 'weekend':
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ height: '200px', borderRadius: '16px', background: 'url(/banner_apple.png) center/cover', border: `1px solid ${borderColor}`, display: 'flex', alignItems: 'flex-end', padding: '16px' }}>
                <div style={{ background: 'rgba(255,255,255,0.9)', padding: '8px 16px', borderRadius: '20px', fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>📍 Current Vibe: Weekend Getaway</div>
              </div>
              <div style={{ background: bgCard, borderRadius: '16px', padding: '16px', border: `1px solid ${borderColor}` }}>
                <div style={{ fontSize: '14px', fontWeight: '700', color: textStrong, marginBottom: '8px' }}>📍 Miami Beach, FL</div>
                <p style={{ margin: 0, fontSize: '14px', color: textMuted }}>Just relaxing. Thinking about doing absolutely nothing today.</p>
              </div>
              {roomMessages.map((msg, i) => (
                <div key={msg.id || i} style={{ background: bgCard, borderRadius: '16px', padding: '16px', border: `1px solid ${borderColor}` }}>
                  <div style={{ fontSize: '14px', fontWeight: '700', color: textStrong, marginBottom: '8px' }}>📍 Somewhere, Earth</div>
                  {msg.type === 'poll' ? <RoomPoll msg={msg} /> : (
                    <>
                      <p style={{ margin: 0, fontSize: '14px', color: textMuted }}>{msg.text}</p>
                      {msg.image && (msg.image.match(/\.(mp4|mov|webm)$/i) ? <video src={`${API_URL || ''}/uploads/${msg.image}`} controls style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} /> : <img src={`${API_URL || ''}/uploads/${msg.image}`} style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} />)}
                    </>
                  )}
                </div>
              ))}
            </div>
          )
        case 'green-room':
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ background: '#ecfdf5', border: '1px solid #10b981', color: '#065f46', padding: '12px', borderRadius: '12px', textAlign: 'center', fontSize: '14px', fontWeight: '700' }}>
                👋 Welcome insiders!
              </div>
              {roomMessages.map((msg, i) => (
                <div key={msg.id || i} style={{ display: 'flex', gap: '12px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#f59e0b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>👋</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ background: bgCard, padding: '12px', borderRadius: '0 12px 12px 12px', color: textStrong, fontSize: '14px', border: `1px solid ${borderColor}` }}>
                      {msg.type === 'poll' ? <RoomPoll msg={msg} /> : (
                        <>
                          {msg.text}
                          {msg.image && (msg.image.match(/\.(mp4|mov|webm)$/i) ? <video src={`${API_URL || ''}/uploads/${msg.image}`} controls style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} /> : <img src={`${API_URL || ''}/uploads/${msg.image}`} style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} />)}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        case 'memes':
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {roomMessages.map((msg, i) => (
                <div key={msg.id || i} style={{ background: bgCard, borderRadius: '16px', border: `1px solid ${borderColor}`, overflow: 'hidden' }}>
                  {msg.type === 'poll' ? (
                    <div style={{ padding: '20px' }}><RoomPoll msg={msg} /></div>
                  ) : msg.image ? (
                    (msg.image.match(/\.(mp4|mov|webm)$/i) ? <video src={`${API_URL || ''}/uploads/${msg.image}`} controls style={{ width: '100%', display: 'block', backgroundColor: '#e2e8f0', minHeight: '200px', objectFit: 'cover' }} /> : <img src={`${API_URL || ''}/uploads/${msg.image}`} style={{ width: '100%', display: 'block', backgroundColor: '#e2e8f0', minHeight: '200px', objectFit: 'cover' }} />)
                  ) : (
                    <div style={{ padding: '20px', textAlign: 'center', color: textStrong }}>{msg.text}</div>
                  )}
                  <div style={{ padding: '12px', display: 'flex', justifyContent: 'space-around', background: 'var(--bg-secondary)' }}>
                    <span style={{ fontSize: '24px' }}>😂</span>
                    <span style={{ fontSize: '24px' }}>💀</span>
                  </div>
                </div>
              ))}
            </div>
          )
        case 'vault':
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div style={{ background: 'linear-gradient(135deg, #1e293b, #0f172a)', borderRadius: '16px', padding: '24px', border: '1px solid #334155', color: '#fff', textAlign: 'center', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)' }}>
                <div style={{ fontSize: '48px', marginBottom: '8px' }}>⚡</div>
                <h3 style={{ margin: '0 0 8px 0', fontSize: '20px', fontWeight: '800', letterSpacing: '0.5px' }}>VIP Vault Active</h3>
                <p style={{ margin: 0, fontSize: '14px', color: '#94a3b8', lineHeight: 1.5 }}>
                  You have unlocked exclusive access. Secret perks, limited drops, and early stock access will appear here weekly.
                </p>
                <div style={{ marginTop: '20px', display: 'inline-block', background: '#3b82f6', color: '#fff', padding: '8px 16px', borderRadius: '20px', fontSize: '12px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  Next Drop: Friday 12:00 PM
                </div>
              </div>

              <div style={{ background: '#fef3c7', borderRadius: '16px', padding: '16px', border: '1px solid #fde68a', color: '#92400e' }}>
                <div style={{ fontSize: '14px', fontWeight: '800', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>🎁</span> Current Perk
                </div>
                <p style={{ margin: 0, fontSize: '14px', lineHeight: 1.5 }}>
                  Use code <strong style={{ background: '#fff', padding: '2px 6px', borderRadius: '4px', border: '1px dashed #d97706' }}>VAULT20</strong> for 20% off all MagSafe accessories. Valid for the next 24 hours only.
                </p>
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {roomMessages.map((msg, i) => (
                  <div key={msg.id || i} style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#3b82f6', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>U</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '13px', color: textMuted, marginBottom: '4px' }}>{msg.sender_name || 'VIP Member'}</div>
                      <div style={{ background: bgCard, padding: '12px', borderRadius: '0 12px 12px 12px', color: textStrong, fontSize: '14px', border: `1px solid ${borderColor}` }}>
                        {msg.type === 'poll' ? <RoomPoll msg={msg} /> : (
                          <>
                            {msg.text}
                            {msg.image && (msg.image.match(/\.(mp4|mov|webm)$/i) ? <video src={`${API_URL || ''}/uploads/${msg.image}`} controls style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} /> : <img src={`${API_URL || ''}/uploads/${msg.image}`} style={{ width: '100%', borderRadius: '8px', marginTop: '8px' }} />)}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        default:
          return <div style={{ textAlign: 'center', color: textMuted }}>Room content coming soon.</div>
      }
    }

    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: bgPrimary }}>
        {/* Header */}
        <header style={{ backgroundColor: bgCard, borderBottom: `1px solid ${borderColor}`, padding: '12px 20px', position: 'sticky', top: 0, zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <button onClick={() => { window.history.pushState({}, '', '/join-rooms'); setCurrentPath('/join-rooms'); window.scrollTo(0, 0); }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: textStrong, width: '40px', textAlign: 'left' }}>&larr;</button>
          <div style={{ flex: 1, textAlign: 'center' }}>
            <span style={{ fontSize: '18px', fontWeight: '800', color: textStrong, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <span>{room.emoji}</span> {room.name}
            </span>
          </div>
          <div style={{ width: '40px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            {isJoined && (
              <>
                <button onClick={handleToggleMute} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: isMuted ? textMuted : textStrong, padding: 0 }} title={isMuted ? "Unmute Room" : "Mute Room"}>
                  {isMuted ? '🔕' : '🔔'}
                </button>
                <button onClick={handleLeave} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: '#ef4444', padding: 0 }} title="Leave Room">
                  🚪
                </button>
              </>
            )}
          </div>
        </header>

        <main style={{ flex: 1, maxWidth: '600px', margin: '0 auto', width: '100%', padding: '20px 16px', display: 'flex', flexDirection: 'column', paddingBottom: '80px' }}>
          {renderRoomContent()}
        </main>
        
        {/* Chat Input Bar */}
        <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: bgCard, borderTop: `1px solid ${borderColor}`, padding: '12px 16px', zIndex: 50, boxShadow: '0 -2px 8px rgba(0,0,0,0.04)' }}>
          <div style={{ maxWidth: '600px', margin: '0 auto' }}>
            {!isJoined ? (
              <button onClick={handleJoin} style={{ width: '100%', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '12px', padding: '14px', fontSize: '16px', fontWeight: '800', cursor: 'pointer', boxShadow: 'var(--shadow-btn)' }}>
                Join Group
              </button>
            ) : (
              <form onSubmit={(e) => handleSendMessage(roomId, e)} style={{ display: 'flex', gap: '12px' }}>
                <button type="button" onClick={(e) => handleDumpMeme(roomId, e)} style={{ background: bgPrimary, border: `1px solid ${borderColor}`, borderRadius: '12px', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', fontSize: '20px', flexShrink: 0, color: textStrong }}>＋</button>
                {roomId === 'memes' ? (
                  <button type="button" onClick={(e) => handleDumpMeme(roomId, e)} style={{ flex: 1, background: '#f59e0b', color: '#fff', border: 'none', borderRadius: '12px', fontWeight: '800', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>🗑️ Dump Meme</button>
                ) : (
                  <input type="text" value={messageInput} onChange={e => setMessageInput(e.target.value)} placeholder={`Message ${room.name}...`} style={{ flex: 1, background: bgPrimary, border: `1px solid ${borderColor}`, borderRadius: '12px', padding: '0 16px', fontSize: '14px', outline: 'none', color: textStrong }} />
                )}
                {roomId !== 'memes' && (
                  <button type="submit" style={{ background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: '12px', width: '44px', height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, boxShadow: 'var(--shadow-btn)' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
                  </button>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (currentPath === '/claim-drops') {


    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-secondary)' }}>
        <header style={{ backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border)', padding: '12px 20px', position: 'sticky', top: 0, zIndex: 10, display: 'flex', alignItems: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <button onClick={() => { window.history.pushState({}, '', '/explore'); setCurrentPath('/explore'); window.scrollTo(0, 0); }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
          <div style={{ flex: 1, textAlign: 'center' }}>
            <span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              <span>🎟️</span> Exclusive Claim Drops
            </span>
          </div>
          <div style={{ width: '24px' }}></div>
        </header>

        <main style={{ flex: 1, maxWidth: '600px', margin: '0 auto', width: '100%', padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {drops.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--ink-muted)' }}>
              <span style={{ fontSize: '48px', display: 'block', marginBottom: '16px' }}>🎟️</span>
              <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)', marginBottom: '8px' }}>No active drops right now</h3>
              <p style={{ fontSize: '15px' }}>Stay tuned! New exclusive drops are coming soon to the Insider fam.</p>
            </div>
          )}
          {drops.map((drop) => (
            <div key={drop._id} style={{ background: drop.disabled ? 'var(--bg-secondary)' : 'var(--bg-card)', borderRadius: '16px', padding: '16px', border: '1px solid var(--border)', boxShadow: drop.disabled ? 'none' : 'var(--shadow-card)', opacity: drop.disabled ? 0.9 : 1 }}>
              <div style={{ display: 'flex', gap: '16px', marginBottom: '16px', position: 'relative' }}>
                <div style={{ width: '80px', height: '80px', borderRadius: '12px', background: '#f1f5f9', flexShrink: 0, overflow: 'hidden' }}>
                  {drop.image && <img src={`${API_URL}/uploads/${drop.image}`} alt={drop.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  {drop.title && <div style={{ fontSize: '16px', fontWeight: '800', color: 'var(--ink-strong)' }}>{drop.title}</div>}
                  {drop.price && <div style={{ fontSize: '20px', fontWeight: '900', color: 'var(--ink-strong)' }}>{drop.price}</div>}
                  {drop.subtitle && <div style={{ fontSize: '14px', color: 'var(--ink-muted)' }}>{drop.subtitle}</div>}
                </div>
                
                {drop.expires && (
                  <div style={{ position: 'absolute', top: 0, right: 0, background: drop.expireColor, color: drop.expireText, padding: '4px 10px', borderRadius: '8px', fontSize: '12px', fontWeight: '700' }}>
                    {drop.expires}
                  </div>
                )}
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <button disabled={drop.disabled} style={{ padding: '12px', borderRadius: '12px', background: drop.disabled ? '#d1d5db' : '#22c55e', color: drop.disabled ? '#9ca3af' : '#fff', fontWeight: '800', border: 'none', cursor: drop.disabled ? 'not-allowed' : 'pointer', fontSize: '14px' }}>
                  {drop.disabled ? 'Ended' : 'Claim Drop'}
                </button>
                <button style={{ padding: '12px', borderRadius: '12px', background: '#fee2e2', color: '#dc2626', fontWeight: '800', border: 'none', cursor: 'pointer', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                  Reject
                </button>
              </div>
            </div>
          ))}
        </main>
      </div>
    )
  }

  if (currentPath === '/insider-games') {
    const games = [
      { name: 'Water Color Sort', emoji: '🧪', id: 'water-sort', desc: 'Sort colors into tubes until each tube holds one color!' },
      { name: 'Solitaire', emoji: '♠️', id: 'solitaire', desc: 'Classic Klondike card sorting game — stack suits from Ace to King!' },
      { name: 'Ludo', emoji: '🎲', id: 'ludo', desc: 'Roll dice, race your 4 tokens around the board, capture & reach Home!' },
      { name: 'Tic Tac Toe', emoji: '❌', id: 'tic-tac-toe', desc: 'Classic 3×3 grid. Beat the computer!' },
      { name: 'Connect Four', emoji: '🔴', id: 'connect-four', desc: 'Drop discs & connect 4 in a row!' },
      { name: 'Memory Match', emoji: '🃏', id: 'memory-match', desc: 'Flip cards & find matching pairs!' },
    ]
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-secondary)' }}>
        <header style={{ backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border)', padding: '12px 20px', position: 'sticky', top: 0, zIndex: 10, display: 'flex', alignItems: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
          <button onClick={() => { window.history.pushState({}, '', '/explore'); setCurrentPath('/explore'); window.scrollTo(0, 0); }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
          <div style={{ flex: 1, textAlign: 'center' }}>
            <span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)' }}>🎮 Insider Games</span>
          </div>
          <div style={{ width: '24px' }}></div>
        </header>
        <main style={{ flex: 1, maxWidth: '600px', margin: '0 auto', width: '100%', padding: '20px 16px 110px' }}>
          {games.map((g, i) => (
            <div key={i} onClick={() => { window.history.pushState({}, '', `/insider-game/${g.id}`); setCurrentPath(`/insider-game/${g.id}`); window.scrollTo(0, 0); }} style={{ background: 'var(--bg-card)', borderRadius: '16px', padding: '20px', marginBottom: '16px', boxShadow: 'var(--shadow-card)', border: '1px solid var(--border)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', flexShrink: 0 }}>{g.emoji}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--ink-strong)' }}>{g.name}</div>
                <div style={{ fontSize: '13px', color: 'var(--ink-muted)', marginTop: '4px' }}>{g.desc}</div>
              </div>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
            </div>
          ))}
        </main>
      </div>
    )
  }

  if (currentPath.startsWith('/insider-game/')) {
    const gameId = currentPath.split('/').pop()
    const roomParam = (() => {
      try {
        return new URLSearchParams(window.location.search).get('room') || ''
      } catch {
        return ''
      }
    })()
    const goBack = () => { window.history.pushState({}, '', '/insider-games'); setCurrentPath('/insider-games'); window.scrollTo(0, 0); }

    const gameConfig = {
      'water-sort': { title: '🧪 Water Color Sort', component: <WaterSortGame />, desc: 'Tap a tube to lift it, then tap another tube to pour. Matching top colors only, or pour into an empty tube. Fill each tube with a single color to win!' },
      'solitaire': { title: '♠️ Solitaire', component: <SolitaireGame initialRoomCode={roomParam} />, desc: 'Play Solo or invite a friend to race the exact same deal! Tap cards to move descending alternating colors or send Aces+ up to Foundations.' },
      'ludo': { title: '🎲 Ludo', component: <LudoGame initialRoomCode={roomParam} />, desc: 'Play vs Bot or invite a friend with a room link! Roll 6 to bring tokens out of base, land on opponents to capture them, and reach all 4 Home to win!' },
      'tic-tac-toe': { title: '❌ Tic Tac Toe', component: <TicTacToeGame initialRoomCode={roomParam} />, desc: 'Tap any empty square to place your X. Get three in a row (horizontal, vertical, or diagonal) before the computer does!' },
      'connect-four': { title: '🔴 Connect Four', component: <ConnectFourGame initialRoomCode={roomParam} />, desc: 'Tap the ▼ arrow to drop your red disc into a column. Connect four discs in a row — horizontally, vertically, or diagonally — to win!' },
      'memory-match': { title: '🃏 Memory Match', component: <MemoryMatchGame initialRoomCode={roomParam} />, desc: 'Tap two cards to flip them. If they match, they stay face up. Find all 8 pairs in as few moves as possible!' },
    }

    const game = gameConfig[gameId]
    if (game) {
      return (
        <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-secondary)' }}>
          <header style={{ backgroundColor: 'var(--bg-card)', borderBottom: '1px solid var(--border)', padding: '12px 16px', position: 'sticky', top: 0, zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}>
            <button onClick={goBack} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: 'var(--ink-strong)', padding: 0 }}>&larr;</button>
            <div style={{ textAlign: 'center' }}><span style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)' }}>{game.title}</span></div>
            <button
              type="button"
              onClick={() => {
                const url = `${window.location.origin}/insider-game/${gameId}`
                if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).catch(() => {})
                showWallToast('✓ Game link copied! Tap Play vs Friend for a room invite link')
              }}
              style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '999px', padding: '5px 10px', fontSize: '11.5px', fontWeight: '800', color: 'var(--accent)', cursor: 'pointer' }}
            >
              🔗 Share
            </button>
          </header>
          <main style={{ flex: 1, maxWidth: '600px', margin: '0 auto', width: '100%', padding: '24px 16px 110px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
            <Suspense fallback={<div style={{ padding: '40px', fontWeight: '700', color: 'var(--ink-muted)' }}>Loading game...</div>}>
              {game.component}
            </Suspense>
            <div style={{ background: 'var(--bg-card)', borderRadius: '14px', padding: '14px 18px', border: '1px solid var(--border)', maxWidth: '320px', textAlign: 'center' }}>
              <div style={{ fontSize: '12px', fontWeight: '800', color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '6px' }}>How to Play</div>
              <div style={{ fontSize: '13px', color: 'var(--ink-muted)', lineHeight: '1.5' }}>{game.desc}</div>
            </div>
          </main>
        </div>
      )
    }
  }

  if (currentPath === '/reels') {
    return (
      <div key="reels-view" className={pageTransitionClass} style={{ minHeight: '100vh', background: '#000' }}>
        <ReelsPage allReels={computedAllReels} onClose={() => navigateToTab('/')} API_URL={API_URL} />
      </div>
    )
  }

  if (currentPath === '/news') {
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <main className="main" style={{ paddingTop: '20px', flex: 1, backgroundColor: 'var(--bg-default)' }}>
           <div className="container" style={{ maxWidth: '1000px', margin: '0 auto', padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
                 <button onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/') }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
                 <h2 style={{ margin: 0, fontSize: '28px', fontWeight: '900', color: 'var(--ink-strong)' }}>News and tips</h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '24px' }}>
                {publicNews.map((b) => (
                  <div key={b.id} onClick={() => { setSelectedNews(b); window.history.pushState({}, '', '/news-detail'); setCurrentPath('/news-detail'); window.scrollTo(0,0) }} style={{ display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', cursor: 'pointer' }}>
                    <div style={{ width: '100%', aspectRatio: '1/1', borderRadius: '16px', overflow: 'hidden', marginBottom: '16px', backgroundColor: b.color }}>
                      {b.photo && <img src={`${API_URL}/uploads/${b.photo}`} alt="Article cover" loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                    </div>
                    <span style={{ fontSize: '12px', fontWeight: '800', color: b.color, marginBottom: '8px', textTransform: 'uppercase' }}>{b.category}</span>
                    <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '900', color: 'var(--ink-strong)', lineHeight: 1.4 }}>{b.title}</h3>
                    <div style={{ fontSize: '12px', color: '#64748b', marginTop: '12px' }}>{new Date(b.created_at).toLocaleDateString()}</div>
                  </div>
                ))}
                {publicNews.length === 0 && <p style={{ color: '#64748b', gridColumn: '1 / -1', textAlign: 'center', padding: '40px' }}>No news available yet.</p>}
              </div>
           </div>
        </main>
      </div>
    )
  }

  if (currentPath === '/screening' || currentPath.startsWith('/screening/')) {
    const activeScreening = screenings.find(s => String(s.id) === String(selectedScreeningId)) || screenings[0] || null
    const startedAtMs = activeScreening ? new Date(activeScreening.started_at || activeScreening.created_at || Date.now()).getTime() : Date.now()
    if (activeScreening && (screeningJoinAtRef.current.id !== activeScreening.id || screeningJoinAtRef.current.nonce !== screeningSyncNonce)) {
      screeningJoinAtRef.current = {
        id: activeScreening.id,
        nonce: screeningSyncNonce,
        offsetSec: Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000))
      }
    }
    const joinOffsetSec = activeScreening ? screeningJoinAtRef.current.offsetSec : 0
    const ongoingElapsedSec = activeScreening ? Math.max(0, Math.floor((screeningClockNow - startedAtMs) / 1000)) : 0
    const playerInfo = getEmbeddableScreeningVideo(activeScreening?.video_url, joinOffsetSec)

    const sendScreeningComment = async (e) => {
      e.preventDefault()
      if (!activeScreening || !screeningCommentInput.trim()) return
      if (!currentUser) { setShowAuthModal(true); return }
      const text = screeningCommentInput.trim()
      setScreeningCommentInput('')
      try {
        const res = await fetch(`${API_URL || ''}/api/screenings/${activeScreening.id}/comment`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            author: currentUser.name,
            author_emoji: currentUser.emoji || '😎',
            text
          })
        })
        if (res.ok) fetchPublicScreenings()
      } catch {}
    }

    const sendScreeningReaction = async (emoji) => {
      if (!activeScreening) return
      try {
        const res = await fetch(`${API_URL || ''}/api/screenings/${activeScreening.id}/react`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ emoji })
        })
        if (res.ok) fetchPublicScreenings()
      } catch {}
    }

    const inviteToScreening = (scr) => {
      if (!scr) return
      const inviteUrl = `${window.location.origin}/?screening=${encodeURIComponent(scr.id)}`
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(inviteUrl).catch(() => {})
      showWallToast('✓ Screening invite link copied!')
      if (navigator.share) {
        navigator.share({
          title: `Watch "${scr.title}" Live on Caseily Theater`,
          text: `Join our live Caseily Theater screening hosted by ${scr.host_name || 'CASEILYplus+'}!`,
          url: inviteUrl
        }).catch(() => {})
      }
    }

    const totalReactions = activeScreening
      ? Object.values(activeScreening.reactions || {}).reduce((acc, v) => acc + (Number(v) || 0), 0)
      : 0
    const THEATER_ROWS = [
      { row: 'A', seats: [1, 2, 3, null, 4, 5, 6] },
      { row: 'B', seats: [1, 2, 3, 4, null, 5, 6, 7, 8] },
      { row: 'C', seats: [1, 2, 3, 4, 5, null, 6, 7, 8, 9, 10] }
    ]

    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: '#020617', color: '#f8fafc', paddingBottom: '110px' }}>
        <header style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(90deg, #020617 0%, #0b1120 55%, #172554 100%)', color: '#fff', position: 'sticky', top: 0, zIndex: 20 }}>
          <button
            type="button"
            onClick={() => {
              if (screeningLocked) {
                showWallToast('🔒 Unlock Theater first — Screening stays live in the background')
                return
              }
              setSelectedScreeningId(null)
              window.history.pushState({}, '', '/explore')
              setCurrentPath('/explore')
              window.scrollTo(0, 0)
            }}
            style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer', color: '#fff', opacity: screeningLocked ? 0.45 : 1 }}
          >
            &larr;
          </button>
          <div style={{ fontWeight: '900', fontSize: '16px', letterSpacing: '0.3px', display: 'flex', alignItems: 'center', gap: '7px' }}>
            <span>🎭 Caseily Theater</span>
          </div>
          {activeScreening ? (
            <button
              type="button"
              onClick={() => {
                setScreeningLocked(l => {
                  const next = !l
                  showWallToast(next ? '🔒 Theater Locked — Screening runs continuously even if you leave!' : '🔓 Theater Unlocked')
                  return next
                })
              }}
              style={{
                background: screeningLocked ? '#f59e0b' : 'rgba(255,255,255,0.14)',
                border: '1px solid rgba(255,255,255,0.28)',
                borderRadius: '999px',
                padding: '5px 11px',
                color: screeningLocked ? '#0f172a' : '#fff',
                fontSize: '11.5px',
                fontWeight: '900',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              {screeningLocked ? '🔒 Locked' : '🔓 Lock'}
            </button>
          ) : (
            <div style={{ width: '24px' }} />
          )}
        </header>

        <main style={{ flex: 1, maxWidth: '540px', margin: '0 auto', width: '100%', padding: '14px 12px', boxSizing: 'border-box' }}>
          {screenings.length > 1 && !screeningLocked && (
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', marginBottom: '12px', scrollbarWidth: 'none' }}>
              {screenings.map(scr => (
                <button
                  key={scr.id}
                  type="button"
                  onClick={() => setSelectedScreeningId(scr.id)}
                  style={{
                    padding: '7px 13px',
                    borderRadius: '999px',
                    border: activeScreening?.id === scr.id ? '1px solid rgba(96,165,250,0.6)' : '1px solid rgba(255,255,255,0.18)',
                    background: activeScreening?.id === scr.id ? '#1e3a8a' : 'rgba(255,255,255,0.08)',
                    color: '#fff',
                    fontSize: '12px',
                    fontWeight: '700',
                    whiteSpace: 'nowrap',
                    cursor: 'pointer'
                  }}
                >
                  🎬 {scr.title}
                </button>
              ))}
            </div>
          )}

          {!activeScreening ? (
            <div className="theater-auditorium" style={{ padding: '28px 18px', textAlign: 'center' }}>
              <div className="theater-curtain-left" />
              <div className="theater-curtain-right" />
              <div style={{ position: 'relative', zIndex: 4, padding: '8px 16px' }}>
                <div style={{ fontSize: '44px', marginBottom: '10px' }}>🎭</div>
                <h3 style={{ margin: '0 0 8px', fontSize: '19px', fontWeight: '900', color: '#ffffff' }}>No Live Screening Right Now</h3>
                <p style={{ margin: '0 auto 22px', maxWidth: '300px', fontSize: '13px', color: 'rgba(226,232,240,0.78)', lineHeight: 1.5 }}>
                  Only Admin schedules and launches screenings. Check back when the theater curtains open!
                </p>

                {/* Preview Empty Theater Seating Structure */}
                <div style={{ width: '78%', height: '6px', margin: '0 auto 16px', borderRadius: '999px', background: 'linear-gradient(90deg, transparent, rgba(148,163,184,0.45), transparent)' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center', opacity: 0.65 }}>
                  {THEATER_ROWS.map((r, rIdx) => (
                    <div key={r.row} style={{ display: 'flex', alignItems: 'center', gap: '6px', transform: `scale(${0.92 + rIdx * 0.04})` }}>
                      {r.seats.map((sNum, sIdx) =>
                        sNum === null ? (
                          <div key={`aisle-${sIdx}`} style={{ width: '10px' }} />
                        ) : (
                          <div key={sIdx} style={{ width: '16px', height: '14px', borderRadius: '5px 5px 3px 3px', background: 'rgba(51, 65, 85, 0.85)', border: '1px solid rgba(148,163,184,0.28)' }} />
                        )
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* Animated Cinema Auditorium: Curtains + Curved Screen + Theater Seating */}
              <div className="theater-auditorium">
                <div className="theater-curtain-left" />
                <div className="theater-curtain-right" />

                <div style={{ position: 'relative', zIndex: 4, padding: '0 8px' }}>
                  {/* Ongoing Live Clock + Theater Banner */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', padding: '0 4px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'rgba(239,68,68,0.18)', border: '1px solid rgba(239,68,68,0.45)', padding: '3px 10px', borderRadius: '999px', fontSize: '10.5px', fontWeight: '900', color: '#fca5a5' }}>
                      <span>● ONGOING LIVE</span>
                      <span>• {formatDurationMMSS(ongoingElapsedSec)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setScreeningSyncNonce(n => n + 1)
                        if (screeningVideoRef.current) {
                          const target = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000))
                          if (!screeningVideoRef.current.duration || target < screeningVideoRef.current.duration) {
                            screeningVideoRef.current.currentTime = target
                          } else {
                            screeningVideoRef.current.currentTime = target % screeningVideoRef.current.duration
                          }
                          screeningVideoRef.current.play().catch(() => {})
                        }
                        showWallToast('⟳ Synced to ongoing screening')
                      }}
                      style={{
                        background: 'rgba(59,130,246,0.22)',
                        border: '1px solid rgba(96,165,250,0.45)',
                        borderRadius: '999px',
                        padding: '3px 10px',
                        color: '#bfdbfe',
                        fontSize: '10.5px',
                        fontWeight: '800',
                        cursor: 'pointer'
                      }}
                    >
                      ⟳ Sync Live
                    </button>
                  </div>

                  {/* Curved Theater Screen Frame */}
                  <div className="theater-screen-frame">
                    <div style={{ position: 'relative', width: '100%', aspectRatio: '16/9', background: '#000' }}>
                      {playerInfo.kind === 'iframe' ? (
                        <iframe
                          key={`${activeScreening.id}-${screeningSyncNonce}`}
                          src={playerInfo.src}
                          title={activeScreening.title}
                          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                          allowFullScreen
                          style={{ width: '100%', height: '100%', border: 'none', pointerEvents: screeningLocked ? 'none' : 'auto' }}
                        />
                      ) : playerInfo.kind === 'video' ? (
                        <video
                          ref={screeningVideoRef}
                          key={`${activeScreening.id}-${screeningSyncNonce}`}
                          src={playerInfo.src}
                          controls={!screeningLocked}
                          autoPlay
                          playsInline
                          onLoadedMetadata={(e) => {
                            const vid = e.currentTarget
                            const liveSec = Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000))
                            if (vid.duration && Number.isFinite(vid.duration)) {
                              vid.currentTime = liveSec >= vid.duration ? liveSec % vid.duration : liveSec
                            } else if (liveSec > 0) {
                              vid.currentTime = liveSec
                            }
                            vid.play().catch(() => {})
                          }}
                          style={{ width: '100%', height: '100%' }}
                        />
                      ) : (
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff', padding: '16px', textAlign: 'center' }}>
                          <div style={{ fontSize: '32px', marginBottom: '8px' }}>🎥</div>
                          <div style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px' }}>{activeScreening.title}</div>
                          <a href={activeScreening.video_url} target="_blank" rel="noopener noreferrer" style={{ padding: '10px 18px', borderRadius: '999px', background: '#ef4444', color: '#fff', fontWeight: '800', textDecoration: 'none', fontSize: '13px' }}>
                            Watch Screening Stream ↗
                          </a>
                        </div>
                      )}
                      {screeningLocked && (
                        <div style={{ position: 'absolute', top: '8px', right: '8px', background: 'rgba(15,23,42,0.82)', border: '1px solid rgba(250,204,21,0.55)', color: '#fde047', padding: '4px 10px', borderRadius: '999px', fontSize: '10.5px', fontWeight: '900', zIndex: 5 }}>
                          🔒 SCREEN LOCKED • ONGOING
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Screen Projection Arc + Interactive Cinema Seating Structure */}
                  <div style={{ marginTop: '14px', textAlign: 'center' }}>
                    <div style={{ width: '84%', height: '6px', margin: '0 auto 6px', borderRadius: '50% 50% 0 0', background: 'linear-gradient(90deg, transparent, rgba(147,197,253,0.9), transparent)', boxShadow: '0 4px 14px rgba(59,130,246,0.65)' }} />
                    <div style={{ fontSize: '9px', fontWeight: '800', letterSpacing: '2px', color: 'rgba(191,219,254,0.72)', marginBottom: '10px' }}>
                      THEATER SCREEN • SEAT {selectedTheaterSeat}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', alignItems: 'center' }}>
                      {THEATER_ROWS.map((r, rIdx) => (
                        <div key={r.row} style={{ display: 'flex', alignItems: 'center', gap: '5px', transform: `scale(${0.94 + rIdx * 0.03})` }}>
                          <span style={{ fontSize: '9px', fontWeight: '800', color: 'rgba(148,163,184,0.7)', width: '10px' }}>{r.row}</span>
                          {r.seats.map((sNum, sIdx) => {
                            if (sNum === null) return <div key={`aisle-${sIdx}`} style={{ width: '10px' }} />
                            const seatCode = `${r.row}${sNum}`
                            const isMine = selectedTheaterSeat === seatCode
                            const isOccupied = ((rIdx * 7 + sNum + totalReactions) % 3 === 0)
                            return (
                              <button
                                key={seatCode}
                                type="button"
                                onClick={() => setSelectedTheaterSeat(seatCode)}
                                title={`Seat ${seatCode}`}
                                className={isMine || isOccupied ? 'theater-seat-occupied' : ''}
                                style={{
                                  width: '18px',
                                  height: '15px',
                                  borderRadius: '5px 5px 3px 3px',
                                  padding: 0,
                                  cursor: 'pointer',
                                  border: isMine ? '1.5px solid #fde047' : '1px solid rgba(148,163,184,0.35)',
                                  background: isMine
                                    ? 'linear-gradient(180deg, #f59e0b, #d97706)'
                                    : isOccupied
                                      ? 'linear-gradient(180deg, #2563eb, #1e3a8a)'
                                      : 'rgba(30, 41, 59, 0.9)'
                                }}
                              />
                            )
                          })}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Title, Host, Continuous Note & Invite */}
                  <div style={{ marginTop: '14px', padding: '12px 12px', background: 'rgba(15, 23, 42, 0.85)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.12)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <span style={{ background: '#ef4444', color: '#fff', fontSize: '9.5px', fontWeight: '900', padding: '2px 7px', borderRadius: '999px', letterSpacing: '0.4px' }}>● LIVE</span>
                        <span style={{ fontSize: '14.5px', fontWeight: '800', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{activeScreening.title}</span>
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.72)', marginTop: '3px' }}>
                        Hosted by <strong>{activeScreening.host_name || 'CASEILYplus+'}</strong> • Continues live if you leave &amp; rejoin
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => inviteToScreening(activeScreening)}
                      style={{
                        padding: '8px 13px',
                        borderRadius: '999px',
                        background: 'linear-gradient(135deg, #172554, #2563eb)',
                        border: '1px solid rgba(255,255,255,0.28)',
                        color: '#fff',
                        fontSize: '12px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        flexShrink: 0
                      }}
                    >
                      🔗 Invite
                    </button>
                  </div>
                </div>
              </div>

              {/* YouTube Live Style Reactions Strip */}
              <div style={{ background: '#0f172a', borderRadius: '18px', padding: '10px 12px', border: '1px solid rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                {['🔥', '❤️', '👏', '😂', '😮'].map(em => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => sendScreeningReaction(em)}
                    style={{
                      flex: 1,
                      padding: '7px 4px',
                      borderRadius: '12px',
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.14)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                      fontSize: '13px',
                      fontWeight: '800',
                      color: '#f8fafc'
                    }}
                  >
                    <span style={{ fontSize: '16px' }}>{em}</span>
                    <span>{activeScreening.reactions?.[em] || 0}</span>
                  </button>
                ))}
              </div>

              {/* YouTube Live Comments Stream */}
              <div style={{ background: '#0f172a', borderRadius: '20px', padding: '14px', border: '1px solid rgba(255,255,255,0.12)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '900', color: '#ffffff' }}>
                    Live Theater Chat ({(activeScreening.comments || []).length})
                  </h3>
                  <span style={{ fontSize: '11px', color: '#4ade80', fontWeight: '800' }}>● Live Sync</span>
                </div>

                <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {(activeScreening.comments || []).length === 0 ? (
                    <p style={{ margin: '12px 0', fontSize: '13px', color: 'rgba(226,232,240,0.68)', textAlign: 'center' }}>
                      No live comments yet — react or drop the first message!
                    </p>
                  ) : (
                    (activeScreening.comments || []).map((c, idx) => (
                      <div key={c.id || idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', background: 'rgba(255,255,255,0.06)', padding: '9px 11px', borderRadius: '13px' }}>
                        <span style={{ fontSize: '18px', lineHeight: 1 }}>{c.author_emoji || '😎'}</span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <span style={{ fontSize: '12.5px', fontWeight: '800', color: '#fff', marginRight: '6px' }}>{c.author}</span>
                          <span style={{ fontSize: '13px', color: 'rgba(226,232,240,0.9)' }}>{c.text}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={sendScreeningComment} style={{ display: 'flex', gap: '8px', paddingTop: '4px' }}>
                  <input
                    type="text"
                    value={screeningCommentInput}
                    onChange={e => setScreeningCommentInput(e.target.value)}
                    placeholder={currentUser ? 'Comment live...' : 'Sign in to comment live'}
                    onClick={() => { if (!currentUser) setShowAuthModal(true) }}
                    style={{ flex: 1, padding: '10px 14px', borderRadius: '999px', border: '1px solid rgba(255,255,255,0.18)', background: 'rgba(255,255,255,0.08)', color: '#ffffff', fontSize: '13.5px', outline: 'none' }}
                  />
                  <button type="submit" style={{ padding: '0 16px', borderRadius: '999px', background: '#2563eb', color: '#fff', border: 'none', fontWeight: '800', fontSize: '13px', cursor: 'pointer' }}>
                    Send
                  </button>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    )
  }

  if (currentPath === '/stage-detail' && selectedEvent) {
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-default)', paddingBottom: '110px' }}>
        <header style={{ padding: '14px 18px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(90deg, #0b1120 0%, #172554 60%, #1e3a8a 100%)', color: '#fff', position: 'sticky', top: 0, zIndex: 10 }}>
          <button onClick={() => { window.history.pushState({}, '', '/explore'); setCurrentPath('/explore'); window.scrollTo(0, 0); }} style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer', color: '#fff' }}>&larr;</button>
          <div style={{ fontWeight: '900', fontSize: '16px' }}>🎙️ Stage Lounge • Group Talk &amp; React</div>
          <div style={{ width: '24px' }} />
        </header>
        <main style={{ flex: 1, maxWidth: '640px', margin: '0 auto', width: '100%', padding: '16px 14px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Group Room Header */}
          <div style={{ background: 'linear-gradient(135deg, #0b1120 0%, #172554 60%, #1e3a8a 100%)', borderRadius: '20px', padding: '16px', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              <div style={{ width: '46px', height: '46px', borderRadius: '14px', background: 'rgba(255,255,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', flexShrink: 0 }}>🎙️</div>
              <div style={{ minWidth: 0 }}>
                <h1 style={{ margin: 0, fontSize: '18px', fontWeight: '900', color: '#fff' }}>{selectedEvent.title}</h1>
                <div style={{ fontSize: '12.5px', color: 'rgba(255,255,255,0.78)', marginTop: '2px' }}>
                  Open Group Room • Talk, Chat &amp; Overall Reactions
                </div>
              </div>
            </div>
            <span style={{ background: stageOpen ? '#16a34a' : '#ef4444', color: '#fff', fontSize: '10.5px', fontWeight: '900', padding: '4px 9px', borderRadius: '999px', flexShrink: 0 }}>
              {stageOpen ? '● OPEN' : '🔒 CLOSED'}
            </span>
          </div>

          {!stageOpen && (
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.35)', borderRadius: '16px', padding: '12px 14px', color: '#b91c1c', fontSize: '13px', fontWeight: '700', textAlign: 'center' }}>
              🔒 Open Mic Stage is currently closed by Admin. Wait for Admin to open it to talk &amp; chat!
            </div>
          )}

          {/* Overall Group Reaction Bar */}
          <div style={{ background: 'var(--bg-card)', borderRadius: '18px', padding: '10px 12px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
            {['🔥', '❤️', '👏', '🙌', '🎉'].map(em => (
              <button
                key={em}
                type="button"
                onClick={() => handleStageReaction(em)}
                style={{
                  flex: 1,
                  padding: '8px 4px',
                  borderRadius: '12px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  fontSize: '13px',
                  fontWeight: '800',
                  color: 'var(--ink-strong)'
                }}
              >
                <span style={{ fontSize: '16px' }}>{em}</span>
                <span>{stageReactions?.[em] || 0}</span>
              </button>
            ))}
          </div>

          {/* General Group Room Chat */}
          <div style={{ background: 'var(--bg-card)', borderRadius: '22px', padding: '16px', boxShadow: '0 8px 26px rgba(0,0,0,0.06)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', minHeight: '420px', maxHeight: '62vh' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
              <h2 style={{ fontSize: '16px', fontWeight: '900', color: 'var(--ink-strong)', margin: 0 }}>General Group Chat</h2>
              <span style={{ fontSize: '11.5px', fontWeight: '700', color: 'var(--ink-muted)' }}>{stageMessages.length} messages</span>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', paddingRight: '4px', marginBottom: '12px' }}>
              {stageMessages.length === 0 && <div style={{ textAlign: 'center', color: 'var(--ink-muted)', margin: 'auto', fontSize: '13.5px' }}>No messages yet — say hi to everyone in the group chat! 👋</div>}
              {stageMessages.map(msg => {
                const isMine = msg.author === currentUser?.name
                return (
                  <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', background: isMine ? '#172554' : 'var(--bg-secondary)', color: isMine ? '#fff' : 'var(--ink-strong)', alignSelf: isMine ? 'flex-end' : 'flex-start', padding: '10px 14px', borderRadius: '16px', borderBottomRightRadius: isMine ? 0 : '16px', borderBottomLeftRadius: isMine ? '16px' : 0, maxWidth: '82%' }}>
                    <span style={{ fontSize: '11px', fontWeight: '800', color: isMine ? 'rgba(255,255,255,0.75)' : 'var(--ink-muted)', marginBottom: '3px' }}>
                      {msg.author_emoji || '😎'} {msg.author === 'Admin' ? 'CASEILYplus+' : msg.author}
                    </span>
                    <span style={{ fontSize: '13.5px', lineHeight: 1.4 }}>{msg.content}</span>
                  </div>
                )
              })}
            </div>
            {stageOpen ? (
              <form onSubmit={handleSendStageMessage} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  value={stageMessageInput}
                  onChange={e => setStageMessageInput(e.target.value)}
                  onClick={() => { if (!currentUser) setShowAuthModal(true) }}
                  placeholder={currentUser ? 'Message everyone in Stage...' : 'Log in to join the group chat'}
                  style={{ flex: 1, padding: '11px 14px', borderRadius: '999px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '13.5px', outline: 'none' }}
                />
                <button type="submit" disabled={!currentUser || !stageMessageInput.trim()} style={{ background: '#172554', color: '#fff', border: 'none', borderRadius: '999px', padding: '0 20px', fontWeight: '800', fontSize: '13.5px', cursor: currentUser && stageMessageInput.trim() ? 'pointer' : 'not-allowed', opacity: currentUser && stageMessageInput.trim() ? 1 : 0.55 }}>Send</button>
              </form>
            ) : (
              <div style={{ padding: '11px 14px', borderRadius: '999px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--ink-muted)', fontSize: '12.5px', fontWeight: '700', textAlign: 'center' }}>
                🔒 Chat locked until Admin opens the Stage
              </div>
            )}
          </div>
        </main>
      </div>
    )
  }

  if (currentPath === '/news-detail' && selectedNews) {
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--bg-default)' }}>
        <header style={{ padding: '16px 20px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', background: 'var(--bg-card)', position: 'sticky', top: 0, zIndex: 10 }}>
          <button onClick={() => { window.history.pushState({}, '', '/news'); setCurrentPath('/news'); window.scrollTo(0, 0); }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
          <div style={{ fontWeight: '700', fontSize: '16px', color: 'var(--ink-strong)' }}>Article</div>
        </header>
        <main style={{ flex: 1, maxWidth: '600px', margin: '0 auto', width: '100%' }}>
          <div style={{ width: '100%', height: '240px', backgroundColor: selectedNews.color }}>
            {selectedNews.photo && <img src={`${API_URL}/uploads/${selectedNews.photo}`} alt="Article cover" loading="lazy" decoding="async" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
          </div>
          <div style={{ padding: '24px 20px' }}>
            <span style={{ fontSize: '13px', fontWeight: '800', color: selectedNews.color, textTransform: 'uppercase' }}>{selectedNews.category}</span>
            <h1 style={{ margin: '8px 0 16px 0', fontSize: '28px', fontWeight: '900', color: 'var(--ink-strong)', lineHeight: 1.3 }}>{selectedNews.title}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '32px', color: '#64748b', fontSize: '14px' }}>
              <span>{new Date(selectedNews.created_at).toLocaleString()}</span>
            </div>
            
            <div style={{ fontSize: '16px', lineHeight: 1.6, color: '#334155', whiteSpace: 'pre-wrap', marginBottom: '40px' }}>
              {selectedNews.content}
            </div>

            <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
                <button onClick={async () => {
                  await fetch(`${API_URL}/api/news/${selectedNews.id}/like`, { method: 'POST' });
                  setSelectedNews(prev => ({...prev, likes: (prev.likes||0) + 1}));
                }} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 20px', borderRadius: '16px', background: '#fee2e2', border: 'none', cursor: 'pointer', color: '#ef4444', fontWeight: '600' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                  {selectedNews.likes || 0} Likes
                </button>
              </div>

              <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '16px' }}>Comments ({selectedNews.comments?.length || 0})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '32px' }}>
                {selectedNews.comments?.map(c => (
                  <div key={c.id} style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontWeight: '700', fontSize: '14px', color: 'var(--ink-strong)' }}>{c.username}</span>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>{new Date(c.created_at).toLocaleDateString()}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: '15px', color: '#334155' }}>{c.text}</p>
                  </div>
                ))}
              </div>

              {!currentUser ? (
                <div style={{ background: 'var(--bg-card)', padding: '28px 20px', borderRadius: '16px', border: '1px solid #e2e8f0', textAlign: 'center' }}>
                  <div style={{ fontSize: '26px', marginBottom: '8px' }}>🔒</div>
                  <h4 style={{ margin: '0 0 6px 0', fontSize: '17px', fontWeight: '800', color: 'var(--ink-strong)' }}>Sign In to Comment</h4>
                  <p style={{ margin: '0 0 16px 0', fontSize: '14px', color: '#64748b' }}>Only registered or signed-up members have access to post comments on articles.</p>
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                    <button onClick={() => { setAuthMode('login'); setShowAuthModal(true); }} style={{ padding: '10px 20px', borderRadius: '12px', background: 'var(--accent)', color: '#fff', fontWeight: '700', border: 'none', cursor: 'pointer', fontSize: '14px' }}>
                      Log In
                    </button>
                    <button onClick={() => { setAuthMode('signup'); setShowAuthModal(true); }} style={{ padding: '10px 20px', borderRadius: '12px', background: '#f1f5f9', color: '#334155', fontWeight: '700', border: '1px solid #e2e8f0', cursor: 'pointer', fontSize: '14px' }}>
                      Sign Up
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  if (!currentUser) { setShowAuthModal(true); return; }
                  const form = new FormData(e.target);
                  const text = form.get('text');
                  const username = currentUser.name || 'Caseily Member';
                  const res = await fetch(`${API_URL}/api/news/${selectedNews.id}/comment`, {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({ text, username })
                  });
                  const data = await res.json();
                  if (data.success) {
                    setSelectedNews(prev => ({...prev, comments: [...(prev.comments||[]), data.comment]}));
                    e.target.reset();
                  }
                }} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ fontSize: '13px', color: 'var(--ink-muted)', fontWeight: '600' }}>
                    Commenting as <span style={{ color: 'var(--accent)', fontWeight: '700' }}>{currentUser.name}</span>
                  </div>
                  <textarea name="text" placeholder="Add a comment..." required rows="3" style={{ padding: '12px', borderRadius: '12px', border: '1px solid #e2e8f0', resize: 'vertical', fontSize: '14px' }}></textarea>
                  <button type="submit" style={{ padding: '14px', borderRadius: '12px', background: 'var(--ink-strong)', color: '#fff', fontWeight: '700', border: 'none', cursor: 'pointer', fontSize: '15px' }}>Post Comment</button>
                </form>
              )}
            </div>
          </div>
        </main>
      </div>
    )
  }

  if (['/exclusive-drops', '/loyalty-points'].includes(currentPath)) {
    const titles = {
      '/exclusive-drops': 'Exclusive Drops',
      '/loyalty-points': 'Loyalty Points'
    }
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <main className="main" style={{ paddingTop: '20px', flex: 1, backgroundColor: 'var(--bg-default)' }}>
           <div className="container" style={{ maxWidth: '1000px', margin: '0 auto', padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
                 <button onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/') }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
                 <h2 style={{ margin: 0, fontSize: '28px', fontWeight: '900', color: 'var(--ink-strong)' }}>{titles[currentPath]}</h2>
              </div>
              <div style={{ padding: '40px', textAlign: 'center', backgroundColor: 'var(--bg-card)', borderRadius: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                <p style={{ fontSize: '18px', color: 'var(--ink-muted)' }}>Coming soon...</p>
              </div>
           </div>
        </main>
      </div>
    )
  }

  if (currentPath === '/track-order') {
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <main className="main" style={{ paddingTop: '20px', flex: 1, backgroundColor: 'var(--bg-default)' }}>
          <div className="container" style={{ maxWidth: '600px', margin: '0 auto', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
              <button onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/') }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
              <h2 style={{ margin: 0, fontSize: '28px', fontWeight: '900', color: 'var(--ink-strong)' }}>Track Your Order</h2>
            </div>

            {/* Hero (Tic Tac Toe) */}
            <TicTacToe />

            {/* Tracking Card */}
            <div className="tracking-card" style={{ backgroundColor: 'var(--bg-card)', borderRadius: '32px', padding: '24px', boxShadow: '0 12px 32px rgba(0,0,0,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', backgroundColor: 'var(--bg-secondary)', borderRadius: '32px', padding: '0 20px', marginBottom: '16px', border: '1px solid #f1f5f9' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                <input type="text" style={{ flex: 1, border: 'none', background: 'transparent', padding: '16px 12px', fontSize: '16px', outline: 'none' }} placeholder="Enter your tracking number" value={trackingNumber} onChange={e => setTrackingNumber(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleTrack()} />
              </div>

              <div style={{ position: 'relative', marginBottom: '24px' }} ref={dropdownRef}>
                <button type="button" onClick={() => { setCourierOpen(o => !o); setCourierSearch('') }} style={{ width: '100%', display: 'flex', alignItems: 'center', backgroundColor: 'var(--bg-secondary)', borderRadius: '32px', padding: '16px 20px', border: '1px solid #f1f5f9', color: '#64748b', fontSize: '16px', cursor: 'pointer' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '12px' }}><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
                  <span style={{ flex: 1, textAlign: 'left' }}>{courierDisplayText}</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: courierOpen ? 'rotate(180deg)' : '' }}><polyline points="6 9 12 15 18 9"></polyline></svg>
                </button>
                {courierOpen && (
                  <div className="courier-dropdown-menu">
                    <div className="courier-dropdown-search"><input type="text" placeholder="Search courier…" value={courierSearch} onChange={e => setCourierSearch(e.target.value)} autoFocus /></div>
                    <div className="courier-dropdown-list">
                      {filteredCouriers.map(c => (
                        <div key={c.key} className={`courier-dropdown-item ${selectedCourier === c.key ? 'selected' : ''}`} onClick={() => { setSelectedCourier(c.key); setCourierOpen(false) }}>
                          <span className="flag">{c.country_iso ? isoToFlag(c.country_iso) : '🔍'}</span>
                          <span className="item-name">{c.name}</span>
                          {selectedCourier === c.key && <svg className="check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>}
                        </div>
                      ))}
                      {filteredCouriers.length === 0 && <div className="dropdown-empty">No couriers found</div>}
                    </div>
                  </div>
                )}
              </div>

              <button onClick={handleTrack} disabled={loading || !trackingNumber.trim()} style={{ width: '100%', backgroundColor: 'var(--accent)', color: '#ffffff', borderRadius: '32px', padding: '16px', fontSize: '18px', fontWeight: 'bold', border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                {loading ? <div className="spinner-small" /> : 'Track now'}
              </button>

              {/* Results */}
              {showResults && (
                <div className="results-section" style={{ marginTop: '24px' }}>
                  {loading && <div className="loading-container"><div className="spinner" /><p>Fetching from courier…</p><p className="loading-hint">This may take up to a minute</p></div>}
                  {error && <p className="status-text error">{error}</p>}
                  {result && (
                    <div className="result">
                      <div className="result-head">
                        <div className="oid">Tracking number</div>
                        <h2>{trackingNumber}</h2>
                        {result.courier_name && <div className="selected-courier-badge"><span className="badge-name">{result.courier_name}</span></div>}
                        <div className={getStatusPillClass(result.status_tag)}><span className="dot" />{result.status}</div>
                      </div>
                      {result.message && (
                        <div style={{ marginTop: '16px', padding: '16px', backgroundColor: 'var(--bg-secondary)', borderRadius: '12px', color: 'var(--ink-muted)', fontSize: '14px', lineHeight: '1.5' }}>
                          {result.message}
                        </div>
                      )}
                      {result.events && result.events.length > 0 && (
                        <div className="timeline" style={{ marginTop: '32px' }}>
                          {result.events.map((evt, i) => (
                            <div key={i} className={`tl-step ${i === 0 ? 'current' : ''}`} style={{ animationDelay: `${i * 0.05}s` }}>
                              <div className="tl-step-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', paddingLeft: '8px' }}>
                                <h3 style={{ margin: 0, fontSize: '15px', color: i === 0 ? 'var(--ink-strong)' : 'var(--ink)' }}>{evt.description}</h3>
                                <div style={{ fontSize: '12px', color: 'var(--ink-faint)', whiteSpace: 'nowrap' }}>
                                  {evt.datetime ? new Date(evt.datetime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                                </div>
                              </div>
                              {evt.location && (
                                <p className="step-location" style={{ paddingLeft: '8px', marginTop: '4px', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--ink-muted)' }}>
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                                  {evt.location}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    )
  }

  if (currentPath === '/bulk-order') {
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <main className="main" style={{ paddingTop: '20px', flex: 1, backgroundColor: 'var(--bg-default)' }}>
           <div className="container" style={{ maxWidth: '700px', margin: '0 auto', padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
                 <button onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/') }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
                 <h2 style={{ margin: 0, fontSize: '28px', fontWeight: '900', color: 'var(--ink-strong)' }}>Bulk Order</h2>
              </div>

              {/* Hero Banner Image */}
              <div style={{ marginBottom: '24px', borderRadius: '24px', overflow: 'hidden', boxShadow: '0 12px 32px rgba(0,0,0,0.08)' }}>
                <img src="/bulk_banner.jpg" alt="Your Reliable Partner for Bulk Orders" style={{ width: '100%', display: 'block', height: 'auto' }} />
              </div>

              {/* Connect Info */}
              <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '32px', padding: '28px 24px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', marginBottom: '24px' }}>
                <p style={{ fontSize: '15px', color: '#334155', lineHeight: 1.6, margin: '0 0 20px 0' }}>
                  Connect with us directly on WhatsApp to get verified and gain access to our exclusive catalog, channel, and community links.
                </p>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)', margin: '0 0 16px 0' }}>📱 How to Register via WhatsApp:</h3>
                <p style={{ fontSize: '14px', color: '#64748b', margin: '0 0 16px 0' }}>
                  Send a message to <span style={{ fontWeight: '800', color: '#1e3fd1' }}>+91 9987759029</span> with the following details:
                </p>
                <div style={{ backgroundColor: 'var(--bg-secondary)', borderRadius: '20px', padding: '20px', border: '1px solid #e2e8f0' }}>
                  {[
                    'Your Name',
                    'Shop / Business Name',
                    'Business Type (Online or Retail / Offline)',
                    'Location / City',
                    'Visiting Card / Shop Board Photo (Attach image/document)'
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '10px 0', borderBottom: i < 4 ? '1px solid #e2e8f0' : 'none' }}>
                      <span style={{ color: '#1e3fd1', fontWeight: '800', fontSize: '14px', flexShrink: 0 }}>•</span>
                      <span style={{ fontSize: '14px', fontWeight: '600', color: '#334155' }}>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Next Steps */}
              <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '32px', padding: '28px 24px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)', margin: '0 0 20px 0' }}>Next Steps & Support Hours</h3>
                
                <div style={{ backgroundColor: '#dbeafe', borderRadius: '20px', padding: '20px', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <span style={{ fontSize: '24px' }}>✅</span>
                    <div>
                      <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: '800', color: '#1e3a8a' }}>Verification</h4>
                      <p style={{ margin: 0, fontSize: '14px', color: '#1e40af', lineHeight: 1.5 }}>Once your business details are reviewed and verified, we will share the exclusive WhatsApp channel and community links.</p>
                    </div>
                  </div>
                </div>

                <div style={{ backgroundColor: '#f0fdf4', borderRadius: '20px', padding: '20px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    <span style={{ fontSize: '24px' }}>🕐</span>
                    <div>
                      <h4 style={{ margin: '0 0 4px 0', fontSize: '15px', fontWeight: '800', color: '#166534' }}>Operating Hours</h4>
                      <p style={{ margin: 0, fontSize: '14px', color: '#15803d', lineHeight: 1.5 }}>Monday to Saturday | 10:00 AM – 8:00 PM</p>
                      <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b', lineHeight: 1.4, fontStyle: 'italic' }}>(Queries received on Sundays or after hours will be addressed on the next business day.)</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* WhatsApp CTA */}
              <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                <a href="https://wa.me/919987759029?text=Hi%2C%20I%27d%20like%20to%20register%20for%20wholesale%20%2F%20bulk%20orders.%0A%0AMy%20Name%3A%0AShop%20%2F%20Business%20Name%3A%0ABusiness%20Type%3A%0ALocation%20%2F%20City%3A" target="_blank" rel="noreferrer" style={{ display: 'inline-block', backgroundColor: '#25D366', color: '#fff', padding: '18px 32px', borderRadius: '32px', fontSize: '17px', fontWeight: '800', textDecoration: 'none', width: '100%', boxSizing: 'border-box', boxShadow: '0 8px 24px rgba(37,211,102,0.3)' }}>💬 Register on WhatsApp</a>
              </div>

           </div>
        </main>
      </div>
    )
  }

  if (currentPath === '/events') {
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <main className="main" style={{ paddingTop: '20px', flex: 1, backgroundColor: 'var(--bg-default)' }}>
           <div className="container" style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
                 <button onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/') }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
                 <h2 style={{ margin: 0, fontSize: '28px', fontWeight: '900', color: 'var(--ink-strong)' }}>Apple Event</h2>
              </div>
              
              <div style={{ backgroundColor: 'var(--bg-card)', padding: '30px', borderRadius: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', marginBottom: '24px' }}>
                <h3 style={{ textAlign: 'center', fontSize: '22px', fontWeight: 'bold', marginBottom: '16px' }}>Event starts in:</h3>
                <EventCountdown />
              </div>

              <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                {/* Video Column */}
                <div style={{ flex: '1 1 100%', borderRadius: '16px', overflow: 'hidden', backgroundColor: '#000', display: 'flex', flexDirection: 'column' }}>
                  <iframe style={{ width: '100%', height: '600px', flex: 1 }} src="https://www.youtube.com/embed/39BalPDuTo0" title="Apple Event" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen></iframe>
                </div>
              </div>
           </div>
        </main>
      </div>
    )
  }

  if (currentPath === '/creators-club') {
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <main className="main" style={{ paddingTop: '20px', flex: 1, backgroundColor: 'var(--bg-default)' }}>
           <div className="container" style={{ maxWidth: '1000px', margin: '0 auto', padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
                 <button onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/') }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
                 <h2 style={{ margin: 0, fontSize: '28px', fontWeight: '900', color: 'var(--ink-strong)' }}>Creators Club</h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', alignItems: 'center', backgroundColor: 'var(--bg-card)', padding: '20px', borderRadius: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
                <div style={{ width: '100%', maxWidth: '600px', backgroundColor: '#ebf5ff', padding: '16px 20px', borderRadius: '16px', border: '1px solid #bfdbfe', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                  <p style={{ margin: 0, fontSize: '15px', color: '#1e3a8a', fontWeight: '600', flex: '1 1 200px' }}>Interested in partnering? Connect with us on WhatsApp.</p>
                  <a href="https://wa.me/919987759591" target="_blank" rel="noopener noreferrer" style={{ backgroundColor: '#25D366', color: '#ffffff', padding: '10px 20px', borderRadius: '12px', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/></svg>
                    WhatsApp Us
                  </a>
                </div>
                <img src="/creators-club/hero.png" alt="Become a Caseilyplus+ Creator Partner" style={{ width: '100%', maxWidth: '600px', borderRadius: '16px', border: '1px solid #f1f5f9' }} />
                <img src="/creators-club/how_it_works.png" alt="How it works" style={{ width: '100%', maxWidth: '600px', borderRadius: '16px', border: '1px solid #f1f5f9' }} />
                <img src="/creators-club/free_product.png" alt="Free product" style={{ width: '100%', maxWidth: '600px', borderRadius: '16px', border: '1px solid #f1f5f9' }} />
                <img src="/creators-club/early_access.png" alt="Early access" style={{ width: '100%', maxWidth: '600px', borderRadius: '16px', border: '1px solid #f1f5f9' }} />
                <img src="/creators-club/commissions.png" alt="Commissions" style={{ width: '100%', maxWidth: '600px', borderRadius: '16px', border: '1px solid #f1f5f9' }} />
                <img src="/creators-club/arc_campaigns.png" alt="Arc campaigns" style={{ width: '100%', maxWidth: '600px', borderRadius: '16px', border: '1px solid #f1f5f9' }} />
                <img src="/creators-club/long_term.png" alt="Long term partnerships" style={{ width: '100%', maxWidth: '600px', borderRadius: '16px', border: '1px solid #f1f5f9' }} />
              </div>
           </div>
        </main>
      </div>
    )
  }

  if (currentPath === '/social-welfare') {
    return (
      <div className="layout" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <main className="main" style={{ paddingTop: '20px', flex: 1, backgroundColor: 'var(--bg-default)' }}>
           <div className="container" style={{ maxWidth: '900px', margin: '0 auto', padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
                 <button onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/') }} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', marginRight: '16px', color: 'var(--ink-strong)' }}>&larr;</button>
                 <div>
                   <h2 style={{ margin: 0, fontSize: '28px', fontWeight: '900', color: 'var(--ink-strong)' }}>Social Welfare</h2>
                   <p style={{ margin: '4px 0 0 0', fontSize: '14px', color: 'var(--ink-muted)' }}>Caseily Cares • Community, Sustainability & Youth Empowerment</p>
                 </div>
              </div>

              {/* Hero Impact Banner */}
              <div style={{ background: 'linear-gradient(135deg, #059669 0%, #10b981 50%, #34d399 100%)', borderRadius: '28px', padding: '36px 28px', color: '#ffffff', marginBottom: '28px', boxShadow: '0 12px 36px rgba(16, 185, 129, 0.25)', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'relative', zIndex: 2, maxWidth: '650px' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.2)', backdropFilter: 'blur(8px)', padding: '6px 14px', borderRadius: '20px', fontSize: '13px', fontWeight: '800', marginBottom: '16px', textTransform: 'uppercase', letterSpacing: '1px' }}>
                    🌱 Caseily Cares Foundation
                  </div>
                  <h1 style={{ fontSize: '32px', fontWeight: '900', margin: '0 0 12px 0', lineHeight: 1.2 }}>Small Cases, Big Heart. Powering Social Impact Across India.</h1>
                  <p style={{ fontSize: '16px', opacity: 0.95, margin: 0, lineHeight: 1.6 }}>
                    Every phone case you buy and every review you post fuels our community welfare initiatives — from zero-waste phone case recycling to funding digital education kits for government school students.
                  </p>
                </div>
                <div style={{ position: 'absolute', right: '-20px', bottom: '-20px', fontSize: '130px', opacity: 0.18, pointerEvents: 'none', userSelect: 'none' }}>
                  💚
                </div>
              </div>

              {/* Stats Counters */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '32px' }}>
                {[
                  { value: '14,800+', label: 'Cases Recycled', icon: '♻️', sub: 'Zero plastic to landfills' },
                  { value: '₹5.6 Lakh+', label: 'Education Grants', icon: '🎓', sub: 'Digital kits for students' },
                  { value: '28,500+', label: 'Trees Planted', icon: '🌳', sub: 'Across Western Ghats' },
                  { value: '100% Eco', label: 'Biodegradable Packs', icon: '📦', sub: 'Soy-ink recycled craft' }
                ].map((stat, i) => (
                  <div key={i} style={{ backgroundColor: 'var(--bg-card)', borderRadius: '22px', padding: '22px 18px', textAlign: 'center', boxShadow: '0 4px 18px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '30px', marginBottom: '8px' }}>{stat.icon}</div>
                    <div style={{ fontSize: '26px', fontWeight: '900', color: 'var(--ink-strong)', marginBottom: '4px' }}>{stat.value}</div>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: '#059669', marginBottom: '4px' }}>{stat.label}</div>
                    <div style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>{stat.sub}</div>
                  </div>
                ))}
              </div>

              {/* Initiatives List */}
              <h3 style={{ fontSize: '22px', fontWeight: '900', color: 'var(--ink-strong)', marginBottom: '18px' }}>Our Core Welfare Programs</h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '32px' }}>
                <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '26px', boxShadow: '0 4px 18px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0', display: 'flex', gap: '20px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'linear-gradient(135deg, #10B981, #047857)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', color: '#fff', flexShrink: 0 }}>
                    ♻️
                  </div>
                  <div style={{ flex: 1, minWidth: '240px' }}>
                    <h4 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)' }}>Case Rebirth: Nationwide Trade-In & Recycling Program</h4>
                    <p style={{ margin: '0 0 14px 0', fontSize: '15px', color: '#475569', lineHeight: 1.6 }}>
                      Send us any old or broken phone case (regardless of brand) when upgrading your phone. We partner with ISO-certified recycling facilities in Pune & Bangalore to repurpose silicone and TPU into durable acoustic panels and urban pavement tiles.
                    </p>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '12px', background: '#ecfdf5', color: '#047857', fontSize: '13px', fontWeight: '700' }}>
                      ✨ Get ₹150 store credit for every recycled case
                    </div>
                  </div>
                </div>

                <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '26px', boxShadow: '0 4px 18px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0', display: 'flex', gap: '20px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', color: '#fff', flexShrink: 0 }}>
                    🎓
                  </div>
                  <div style={{ flex: 1, minWidth: '240px' }}>
                    <h4 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)' }}>1% for Student Tech Literacy</h4>
                    <p style={{ margin: '0 0 14px 0', fontSize: '15px', color: '#475569', lineHeight: 1.6 }}>
                      1% of total top-line proceeds from Caseilyplus+ subscriptions and bulk orders goes directly into our Student Digital Kit fund. We equip rural and municipal high schools with STEM coding kits, tablets, and protective equipment.
                    </p>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '12px', background: '#eff6ff', color: '#1d4ed8', fontSize: '13px', fontWeight: '700' }}>
                      📚 Over 42 schools supported in 2025–2026
                    </div>
                  </div>
                </div>

                <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '24px', padding: '26px', boxShadow: '0 4px 18px rgba(0,0,0,0.06)', border: '1px solid #e2e8f0', display: 'flex', gap: '20px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div style={{ width: '56px', height: '56px', borderRadius: '16px', background: 'linear-gradient(135deg, #F59E0B, #B45309)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', color: '#fff', flexShrink: 0 }}>
                    🤝
                  </div>
                  <div style={{ flex: 1, minWidth: '240px' }}>
                    <h4 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: '800', color: 'var(--ink-strong)' }}>Community Volunteer Circle</h4>
                    <p style={{ margin: '0 0 14px 0', fontSize: '15px', color: '#475569', lineHeight: 1.6 }}>
                      Registered Caseily community members earn bonus loyalty points for participating in local beach cleanups, electronics donation drives, and eco-awareness campaigns.
                    </p>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 16px', borderRadius: '12px', background: '#fffbeb', color: '#b45309', fontSize: '13px', fontWeight: '700' }}>
                      🏅 Earn 500 Caseily Loyalty Points per volunteering drive
                    </div>
                  </div>
                </div>
              </div>

              {/* Community Pledge Action */}
              <div style={{ backgroundColor: '#1E293B', borderRadius: '28px', padding: '32px 24px', textAlign: 'center', color: '#ffffff', boxShadow: '0 8px 30px rgba(0,0,0,0.15)', marginBottom: '40px' }}>
                <h3 style={{ fontSize: '24px', fontWeight: '900', margin: '0 0 8px 0' }}>Join the Caseily Social Welfare Network</h3>
                <p style={{ fontSize: '15px', color: '#94A3B8', maxWidth: '520px', margin: '0 auto 20px auto', lineHeight: 1.5 }}>
                  Be part of a community that cares. Sign in with your verified Caseily account to pledge an old case or receive community updates.
                </p>
                {currentUser ? (
                  <div style={{ background: 'rgba(255,255,255,0.1)', padding: '16px 24px', borderRadius: '16px', display: 'inline-block' }}>
                    <div style={{ fontSize: '16px', fontWeight: '800', color: '#34D399', marginBottom: '4px' }}>✓ Welcome to the Impact Circle, {currentUser.name}!</div>
                    <div style={{ fontSize: '13px', color: '#CBD5E1' }}>Your profile ({currentUser.phone}) is enrolled for Caseily Community Welfare updates.</div>
                  </div>
                ) : (
                  <button onClick={() => { setAuthMode('signup'); setShowAuthModal(true); }} style={{ backgroundColor: '#10B981', color: '#ffffff', border: 'none', padding: '14px 32px', borderRadius: '32px', fontSize: '16px', fontWeight: '800', cursor: 'pointer', boxShadow: '0 4px 16px rgba(16,185,129,0.4)', transition: 'transform 0.15s ease' }}>
                    Sign Up to Join the Cause
                  </button>
                )}
              </div>

           </div>
        </main>
      </div>
    )
  }
    return null;
  };

  // ═════════════════════════════════════════════════════════════════════
  // RENDER
  // ═════════════════════════════════════════════════════════════════════

  const secondaryRouteView = renderSecondaryRoute();

  return (
    <div className="app-wrapper" style={{ paddingBottom: currentPath === '/reels' ? 0 : '84px' }}>
      <SplashScreen />

      {/* ─── DIWALI HEADER DECORATION (Toran & Twinkling Lights) ─── */}
      {DIWALI_THEME && <DiwaliHeaderDecoration />}

      {secondaryRouteView ? secondaryRouteView : currentPath === '/explore' ? (
        <div key="explore-view" className={pageTransitionClass} style={{ minHeight: '100vh', background: 'var(--bg-default)', position: 'relative', zIndex: 1 }}>
          {/* Explore Top Header matching reference */}
          <header
            style={{
              background: 'radial-gradient(circle at 18% 15%, rgba(30, 58, 138, 0.45), transparent 55%), radial-gradient(circle at 85% 25%, rgba(23, 37, 84, 0.4), transparent 50%), linear-gradient(165deg, #0b1120 0%, #172554 55%, #1e3a8a 100%)',
              paddingBottom: '44px',
              color: '#ffffff',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            {/* Top Brand Bar */}
            <div
              onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              style={{
                background: 'linear-gradient(90deg, #0b1120 0%, #172554 50%, #1e3a8a 100%)',
                padding: '10px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                borderBottom: '1px solid rgba(255, 255, 255, 0.14)',
                userSelect: 'none'
              }}
            >
              <span style={{ color: '#ffffff', fontWeight: 900, fontSize: '18px', fontFamily: '"Plus Jakarta Sans", sans-serif', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                CASEILY
              </span>
              <span style={{ color: 'rgba(255, 255, 255, 0.88)', fontWeight: 400, fontSize: '16px', fontFamily: '"Plus Jakarta Sans", sans-serif', marginLeft: '1px' }}>
                insider
              </span>
            </div>

            {/* Bold EXPLORE Title */}
            <div style={{ maxWidth: '460px', margin: '0 auto', padding: '18px 20px 6px', boxSizing: 'border-box' }}>
              <h1 style={{
                margin: 0,
                fontSize: '30px',
                fontWeight: '900',
                letterSpacing: '-0.6px',
                color: '#ffffff',
                textShadow: '0 2px 12px rgba(0,0,0,0.28)'
              }}>
                EXPLORE
              </h1>
            </div>
          </header>

          {/* Curved Content Sheet */}
          <div
            className="apple-glass-sheet"
            style={{
              borderTopLeftRadius: '28px',
              borderTopRightRadius: '28px',
              marginTop: '-24px',
              padding: '20px 16px 115px',
              minHeight: 'calc(100vh - 120px)',
              position: 'relative',
              zIndex: 10,
              boxSizing: 'border-box'
            }}
          >
            <div style={{ maxWidth: '460px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>

              {/* ── BLOCK 1: ENTER ROOMS (Full-Width Royal Blue Card) ── */}
              <div
                className="explore-bento-card explore-block-1"
                onClick={() => { window.history.pushState({}, '', '/join-rooms'); setCurrentPath('/join-rooms'); window.scrollTo(0, 0); }}
                style={{
                  background: 'linear-gradient(135deg, #0b1120 0%, #172554 55%, #1e3a8a 100%)',
                  borderRadius: '24px',
                  padding: '18px 16px 14px',
                  color: '#ffffff',
                  cursor: 'pointer',
                  boxShadow: '0 14px 32px rgba(15, 23, 42, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  {/* 3D Layered Speech Bubbles Graphic */}
                  <div style={{ width: '66px', height: '66px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg width="64" height="64" viewBox="0 0 64 64" fill="none">
                      <defs>
                        <linearGradient id="bubbleBackGrad" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#334155" />
                          <stop offset="100%" stopColor="#0f172a" />
                        </linearGradient>
                        <linearGradient id="bubbleFrontGrad" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#1e40af" />
                          <stop offset="100%" stopColor="#172554" />
                        </linearGradient>
                      </defs>
                      <path d="M24 22h28a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6h-5l4 7-11-7H24a6 6 0 0 1-6-6V28a6 6 0 0 1 6-6z" fill="url(#bubbleBackGrad)" opacity="0.9" />
                      <rect x="6" y="12" width="38" height="28" rx="9" fill="url(#bubbleFrontGrad)" />
                      <path d="M16 40l-5 8 12-8H16z" fill="#172554" />
                      <rect x="14" y="21" width="18" height="3.2" rx="1.6" fill="#ffffff" />
                      <rect x="14" y="28" width="22" height="3.2" rx="1.6" fill="rgba(255,255,255,0.85)" />
                    </svg>
                  </div>

                  {/* Title, Avatars, Enter Button */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <div>
                        <h2 style={{ margin: 0, fontSize: '19px', fontWeight: '900', letterSpacing: '-0.3px', color: '#ffffff' }}>
                          Enter Rooms
                        </h2>
                        {/* Overlapping Insider Avatars */}
                        <div style={{ display: 'flex', alignItems: 'center', marginTop: '6px' }}>
                          {['A', 'R', 'K', 'M'].map((init, i) => (
                            <div
                              key={init}
                              style={{
                                width: '24px',
                                height: '24px',
                                borderRadius: '50%',
                                background: ['#f59e0b', '#10b981', '#ec4899', '#38bdf8'][i],
                                border: '2px solid #1d4ed8',
                                marginLeft: i === 0 ? 0 : '-7px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '10.5px',
                                fontWeight: '800',
                                color: '#fff',
                                boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                              }}
                            >
                              {init}
                            </div>
                          ))}
                          <span style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(255,255,255,0.9)', marginLeft: '6px' }}>
                            35+ live
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); window.history.pushState({}, '', '/join-rooms'); setCurrentPath('/join-rooms'); window.scrollTo(0, 0); }}
                        style={{
                          background: '#ffffff',
                          color: '#0f172a',
                          border: 'none',
                          borderRadius: '999px',
                          padding: '8px 14px',
                          fontSize: '13px',
                          fontWeight: '800',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)',
                          flexShrink: 0
                        }}
                      >
                        Enter →
                      </button>
                    </div>

                    <p style={{ margin: '7px 0 0', fontSize: '12px', color: 'rgba(255,255,255,0.9)', lineHeight: 1.35, fontWeight: '500' }}>
                      Join active community discussions · Connect with insiders
                    </p>
                  </div>
                </div>

                {/* Live Rooms Quick Pills copied from Explore Rooms */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    display: 'flex',
                    gap: '8px',
                    marginTop: '12px',
                    paddingTop: '11px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.18)',
                    overflowX: 'auto',
                    scrollbarWidth: 'none'
                  }}
                >
                  {[
                    { name: 'Unboxing Videos', active: '25 users', emoji: '📦', id: 'unboxing' },
                    { name: 'Custom Orders', active: '10 users', emoji: '🎨', id: 'custom-orders' }
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => { window.history.pushState({}, '', `/insider-room/${r.id}`); setCurrentPath(`/insider-room/${r.id}`); window.scrollTo(0, 0); }}
                      style={{
                        flex: 1,
                        minWidth: '150px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        background: 'rgba(255, 255, 255, 0.16)',
                        backdropFilter: 'blur(12px)',
                        WebkitBackdropFilter: 'blur(12px)',
                        border: '1px solid rgba(255, 255, 255, 0.26)',
                        borderRadius: '14px',
                        padding: '7px 10px',
                        color: '#ffffff',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <span style={{ fontSize: '17px', flexShrink: 0 }}>{r.emoji}</span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '12px', fontWeight: '800', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {r.name}
                        </div>
                        <div style={{ fontSize: '10.5px', fontWeight: '700', color: '#6ee7b7' }}>
                          ● {r.active}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* ── BLOCKS 2 & 3: 2-COLUMN BENTO GRID (STAGE + GAMES) ── */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>

                {/* Left Card: STAGE */}
                <div
                  className="explore-bento-card explore-block-2 explore-stage-card"
                  onClick={() => {
                    const ev = liveEvents.length > 0
                      ? liveEvents[0]
                      : { id: 'general_stage', title: 'Open Stage', description: 'Hang out and chat!', location: 'Virtual', date: 'Always Open', time: '24/7' };
                    setSelectedEvent(ev);
                    window.history.pushState({}, '', '/stage-detail');
                    setCurrentPath('/stage-detail');
                    window.scrollTo(0, 0);
                  }}
                  style={{
                    borderRadius: '22px',
                    padding: '15px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    position: 'relative',
                    minHeight: '228px',
                    boxSizing: 'border-box'
                  }}
                >
                  {/* Top Row: • OPEN / CLOSED badge */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '2px' }}>
                    <span style={{
                      background: stageOpen ? 'rgba(255, 255, 255, 0.92)' : 'rgba(15, 23, 42, 0.08)',
                      color: stageOpen ? '#15803d' : '#64748b',
                      padding: '3px 9px',
                      borderRadius: '999px',
                      fontSize: '10px',
                      fontWeight: '800',
                      letterSpacing: '0.4px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.06)'
                    }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: stageOpen ? '#16a34a' : '#94a3b8' }} />
                      {stageOpen ? (liveEvents.length > 0 ? 'LIVE' : 'OPEN') : 'CLOSED'}
                    </span>
                  </div>

                  {/* 3D Microphone Graphic */}
                  <div style={{ display: 'flex', justifyContent: 'center', margin: '4px 0 10px' }}>
                    <svg width="58" height="58" viewBox="0 0 64 64" fill="none">
                      <defs>
                        <linearGradient id="micBody" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#334155" />
                          <stop offset="100%" stopColor="#0f172a" />
                        </linearGradient>
                      </defs>
                      <path d="M14 22c-3 4-3 12 0 16M19 25c-2 2.8-2 7.2 0 10" stroke="#1e3a8a" strokeWidth="2.8" strokeLinecap="round" opacity="0.75" />
                      <path d="M50 22c3 4 3 12 0 16M45 25c2 2.8 2 7.2 0 10" stroke="#1e3a8a" strokeWidth="2.8" strokeLinecap="round" opacity="0.75" />
                      <rect x="24" y="11" width="16" height="26" rx="8" fill="url(#micBody)" />
                      <line x1="28" y1="19" x2="36" y2="19" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
                      <line x1="28" y1="24" x2="36" y2="24" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
                      <line x1="28" y1="29" x2="36" y2="29" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
                      <path d="M19 30v2a13 13 0 0 0 26 0v-2" stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
                      <line x1="32" y1="45" x2="32" y2="53" stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
                      <line x1="24" y1="53" x2="40" y2="53" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
                    </svg>
                  </div>

                  {/* Copy + CTA */}
                  <div>
                    <h3 style={{ margin: 0, fontSize: '19px', fontWeight: '900', color: 'var(--ink-strong)', letterSpacing: '-0.3px' }}>
                      Stage
                    </h3>
                    <p style={{ margin: '4px 0 12px', fontSize: '12px', color: 'var(--ink-muted)', lineHeight: 1.35, fontWeight: '600' }}>
                      {stageOpen ? (liveEvents.length > 0 ? liveEvents[0].title : 'Open Group Talk, Chat & React!') : 'Closed by Admin — opens soon'}
                    </p>
                    <button
                      type="button"
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '999px',
                        background: stageOpen ? '#1e293b' : '#64748b',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '13px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(15, 23, 42, 0.2)'
                      }}
                    >
                      {stageOpen ? (liveEvents.length > 0 ? 'Join Stage' : 'Go Live') : '🔒 View Stage'}
                    </button>
                  </div>
                </div>

                {/* Right Card: GAMES */}
                <div
                  className="explore-bento-card explore-block-3 explore-games-card"
                  onClick={() => { window.history.pushState({}, '', '/insider-games'); setCurrentPath('/insider-games'); window.scrollTo(0, 0); }}
                  style={{
                    borderRadius: '22px',
                    padding: '15px 14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    minHeight: '228px',
                    boxSizing: 'border-box'
                  }}
                >
                  {/* Top spacer to align cleanly with Stage card badge */}
                  <div style={{ height: '18px' }} />

                  {/* 3D Dual-Tone Gamepad Graphic */}
                  <div style={{ display: 'flex', justifyContent: 'center', margin: '4px 0 10px' }}>
                    <svg width="64" height="58" viewBox="0 0 68 60" fill="none">
                      <defs>
                        <linearGradient id="padLeft" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#1e3a8a" />
                          <stop offset="100%" stopColor="#0f172a" />
                        </linearGradient>
                        <linearGradient id="padRight" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#475569" />
                          <stop offset="100%" stopColor="#1e293b" />
                        </linearGradient>
                      </defs>
                      <path d="M34 15H20c-7 0-12.5 5.5-14 14l-1.5 9c-.9 5.2 3.2 9.5 7.8 8 2.8-.9 5.5-3.8 7.7-7h14V15z" fill="url(#padLeft)" />
                      <path d="M34 15h14c7 0 12.5 5.5 14 14l1.5 9c.9 5.2-3.2 9.5-7.8 8-2.8-.9-5.5-3.8-7.7-7H34V15z" fill="url(#padRight)" />
                      <rect x="17" y="23" width="3.5" height="10" rx="1.5" fill="#e2e8f0" />
                      <rect x="13.8" y="26.2" width="10" height="3.5" rx="1.5" fill="#e2e8f0" />
                      <circle cx="48" cy="24" r="2.1" fill="#ffffff" />
                      <circle cx="52" cy="28" r="2.1" fill="#e2e8f0" />
                      <circle cx="44" cy="28" r="2.1" fill="#e2e8f0" />
                      <circle cx="48" cy="32" r="2.1" fill="#ffffff" />
                    </svg>
                  </div>

                  {/* Copy + CTA */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <h3 style={{ margin: 0, fontSize: '19px', fontWeight: '900', color: 'var(--ink-strong)', letterSpacing: '-0.3px' }}>
                        Games
                      </h3>
                      <span style={{
                        background: 'rgba(255, 255, 255, 0.78)',
                        color: '#334155',
                        padding: '2px 7px',
                        borderRadius: '999px',
                        fontSize: '9.5px',
                        fontWeight: '800',
                        whiteSpace: 'nowrap'
                      }}>
                        Win Points
                      </span>
                    </div>
                    <p style={{ margin: '4px 0 12px', fontSize: '12px', color: 'var(--ink-muted)', lineHeight: 1.35, fontWeight: '600' }}>
                      Play interactive games
                    </p>
                    <button
                      type="button"
                      style={{
                        width: '100%',
                        padding: '9px 12px',
                        borderRadius: '999px',
                        background: 'linear-gradient(135deg, #172554, #1e3a8a)',
                        color: '#ffffff',
                        border: 'none',
                        fontSize: '13px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        boxShadow: '0 4px 14px rgba(15, 23, 42, 0.35)'
                      }}
                    >
                      Play
                    </button>
                  </div>
                </div>
              </div>

              {/* ── BLOCK 4: VIDEO SCREENING SECTION (Admin Approved YouTube-Live Style Watch Party) ── */}
              <div
                className="apple-glass-card explore-block-3"
                onClick={() => {
                  if (screenings.length > 0) setSelectedScreeningId(screenings[0].id);
                  window.history.pushState({}, '', '/screening');
                  setCurrentPath('/screening');
                  window.scrollTo(0, 0);
                }}
                style={{
                  borderRadius: '22px',
                  padding: '16px',
                  cursor: 'pointer',
                  background: theme === 'dark'
                    ? 'linear-gradient(135deg, #0b1120 0%, #172554 100%)'
                    : 'linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)',
                  border: '1.5px solid rgba(30, 58, 138, 0.25)',
                  boxShadow: '0 10px 26px rgba(15, 23, 42, 0.08)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '14px',
                      background: 'linear-gradient(135deg, #0b1120, #1e3a8a)',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '20px',
                      flexShrink: 0
                    }}>
                      🎥
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <span style={{ fontSize: '16px', fontWeight: '900', color: 'var(--ink-strong)' }}>Screening</span>
                        {screenings.length > 0 && (
                          <span style={{ fontSize: '9.5px', fontWeight: '900', padding: '2px 7px', borderRadius: '999px', background: '#ef4444', color: '#fff' }}>
                            ● {screenings.length} LIVE
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--ink-muted)', fontWeight: '600', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {screenings.length > 0 ? `${screenings[0].title} • Theater live & seats open` : 'Admin-hosted live theater cinema & seats'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    style={{
                      padding: '8px 13px',
                      borderRadius: '999px',
                      background: '#172554',
                      color: '#fff',
                      border: 'none',
                      fontSize: '12px',
                      fontWeight: '800',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      flexShrink: 0
                    }}
                  >
                    {screenings.length > 0 ? 'Watch Live →' : 'Open →'}
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      ) : currentPath === '/hub' ? (
        <div key="hub-view" className={pageTransitionClass} style={{ minHeight: '100vh', background: 'var(--bg-default)', position: 'relative', zIndex: 1 }}>
          {/* Hub Header */}
          <header
            style={{
              background: 'radial-gradient(circle at 18% 15%, rgba(30, 58, 138, 0.45), transparent 55%), radial-gradient(circle at 85% 25%, rgba(23, 37, 84, 0.4), transparent 50%), linear-gradient(165deg, #0b1120 0%, #172554 55%, #1e3a8a 100%)',
              paddingBottom: '44px',
              color: '#ffffff',
              position: 'relative',
              overflow: 'hidden'
            }}
          >
            <div
              onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              style={{
                background: 'linear-gradient(90deg, #0b1120 0%, #172554 50%, #1e3a8a 100%)',
                padding: '10px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                borderBottom: '1px solid rgba(255, 255, 255, 0.14)',
                userSelect: 'none'
              }}
            >
              <span style={{ color: '#ffffff', fontWeight: 900, fontSize: '18px', fontFamily: '"Plus Jakarta Sans", sans-serif', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                CASEILY
              </span>
              <span style={{ color: 'rgba(255, 255, 255, 0.88)', fontWeight: 400, fontSize: '16px', fontFamily: '"Plus Jakarta Sans", sans-serif', marginLeft: '1px' }}>
                insider
              </span>
            </div>

            <div style={{ maxWidth: '460px', margin: '0 auto', padding: '16px 20px 8px', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <h1 style={{
                margin: 0,
                fontSize: '30px',
                fontWeight: '900',
                letterSpacing: '-0.6px',
                color: '#ffffff',
                textShadow: '0 2px 12px rgba(0,0,0,0.28)'
              }}>
                HUB
              </h1>

              {/* Animated Live Offer Pill in Header Blank Space */}
              {(() => {
                const HUB_OFFERS = [
                  { badge: 'LIVE OFFER', title: 'Buy 2 Cases, Get 1 Gift 🎁', route: '/shop' },
                  { badge: 'FAST PERK', title: 'Free Shipping Across India 🚀', route: '/track-order' },
                  { badge: 'CREATOR DEAL', title: '5★ Verified Drop Specials ⚡', route: '/events' }
                ]
                const offer = HUB_OFFERS[hubOfferIdx % HUB_OFFERS.length]
                return (
                  <button
                    key={offer.badge}
                    type="button"
                    onClick={() => {
                      window.history.pushState({}, '', offer.route)
                      setCurrentPath(offer.route)
                      window.scrollTo(0, 0)
                    }}
                    className="hub-offer-pill"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-end',
                      textAlign: 'right',
                      padding: '8px 13px',
                      borderRadius: '16px',
                      background: 'linear-gradient(135deg, rgba(255,255,255,0.16) 0%, rgba(250,204,21,0.14) 100%)',
                      border: '1px solid rgba(255,255,255,0.26)',
                      backdropFilter: 'blur(12px)',
                      WebkitBackdropFilter: 'blur(12px)',
                      cursor: 'pointer',
                      maxWidth: '220px'
                    }}
                  >
                    <span style={{ fontSize: '9.5px', fontWeight: '900', color: '#fde047', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                      ✨ {offer.badge}
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: '700', color: '#ffffff', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '195px' }}>
                      {offer.title}
                    </span>
                  </button>
                )
              })()}
            </div>
          </header>

          {/* Curved Content Sheet with Utilities */}
          <div
            className="apple-glass-sheet"
            style={{
              borderTopLeftRadius: '28px',
              borderTopRightRadius: '28px',
              marginTop: '-24px',
              padding: '20px 16px 128px',
              minHeight: 'calc(100vh - 120px)',
              position: 'relative',
              zIndex: 10,
              boxSizing: 'border-box'
            }}
          >
            <div style={{ maxWidth: '460px', margin: '0 auto' }}>
              <section id="utilities" className="explore-block-1" style={{ width: '100%' }}>
                <h2 style={{ fontSize: '20px', fontWeight: '900', margin: '0 0 12px 2px', color: 'var(--ink-strong)', letterSpacing: '-0.4px' }}>
                  Utilities
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                  <button
                    className="quick-link-btn"
                    style={{
                      position: 'relative',
                      background: theme === 'dark'
                        ? 'linear-gradient(155deg, rgba(23, 37, 84, 0.92) 0%, rgba(30, 58, 138, 0.78) 100%)'
                        : 'linear-gradient(155deg, #eff6ff 0%, #ffffff 100%)',
                      border: '2px solid #1e3a8a',
                      boxShadow: '0 8px 20px rgba(23, 37, 84, 0.16)',
                      padding: '14px 10px'
                    }}
                    onClick={() => { window.history.pushState({}, '', '/track-order'); setCurrentPath('/track-order'); window.scrollTo(0, 0); }}
                  >
                    <span style={{
                      position: 'absolute',
                      top: '6px',
                      right: '6px',
                      background: '#172554',
                      color: '#fff',
                      fontSize: '8.5px',
                      fontWeight: '800',
                      padding: '2px 6px',
                      borderRadius: '999px',
                      letterSpacing: '0.3px'
                    }}>
                      LIVE
                    </span>
                    <img src="/assets/icons/track-order.svg" alt="Track Your Order" className="quick-link-icon" />
                    <span style={{ fontWeight: '800', color: theme === 'dark' ? '#fff' : '#0b1120' }}>Track Your Order</span>
                  </button>
                  <button
                    className="quick-link-btn"
                    style={{
                      position: 'relative',
                      background: theme === 'dark'
                        ? 'linear-gradient(155deg, rgba(23, 37, 84, 0.92) 0%, rgba(30, 58, 138, 0.78) 100%)'
                        : 'linear-gradient(155deg, #eff6ff 0%, #ffffff 100%)',
                      border: '2px solid #1e3a8a',
                      boxShadow: '0 8px 20px rgba(23, 37, 84, 0.16)',
                      padding: '14px 10px'
                    }}
                    onClick={() => { window.history.pushState({}, '', '/reviews'); setCurrentPath('/reviews'); window.scrollTo(0, 0); }}
                  >
                    <span style={{
                      position: 'absolute',
                      top: '6px',
                      right: '6px',
                      background: '#172554',
                      color: '#fde047',
                      fontSize: '8.5px',
                      fontWeight: '800',
                      padding: '2px 6px',
                      borderRadius: '999px',
                      letterSpacing: '0.3px'
                    }}>
                      ★ TOP
                    </span>
                    <img src="/assets/icons/post-review.svg" alt="Post a Review" className="quick-link-icon" />
                    <span style={{ fontWeight: '800', color: theme === 'dark' ? '#fff' : '#0b1120' }}>Post a Review</span>
                  </button>
                </div>

                <div className="quick-links-bar" style={{ margin: '0 auto 10px', padding: 0, maxWidth: '100%' }}>
                  <button
                    className="quick-link-btn"
                    onClick={() => {
                      window.history.pushState({}, '', '/news');
                      setCurrentPath('/news');
                      window.scrollTo(0, 0);
                    }}
                  >
                    <img src="/assets/icons/techblogs-news.svg" alt="Techblogs & News" className="quick-link-icon" />
                    <span>Techblogs & News</span>
                  </button>
                  <button className="quick-link-btn" onClick={() => { window.history.pushState({}, '', '/social-welfare'); setCurrentPath('/social-welfare'); window.scrollTo(0, 0); }}>
                    <img src="/assets/icons/social-welfare.svg" alt="Social Welfare" className="quick-link-icon" />
                    <span>Social Welfare</span>
                  </button>
                  <button className="quick-link-btn" onClick={() => { window.history.pushState({}, '', '/creators-club'); setCurrentPath('/creators-club'); window.scrollTo(0, 0); }}>
                    <img src="/assets/icons/creators-club.svg" alt="Creators Club" className="quick-link-icon" />
                    <span>Creators Club</span>
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '8px' }}>
                  <button className="quick-link-btn" style={{ position: 'relative' }} onClick={() => { window.history.pushState({}, '', '/bulk-order'); setCurrentPath('/bulk-order'); window.scrollTo(0, 0); }}>
                    {DIWALI_THEME && <span className="festive-pill-badge" style={{ position: 'absolute', top: '-6px', right: '-4px', fontSize: '8.5px', padding: '1px 5px', zIndex: 2 }}>Gifting</span>}
                    <img src="/assets/icons/bulk-order.svg" alt="Bulk Order" className="quick-link-icon" style={DIWALI_THEME ? { filter: 'drop-shadow(0 0 6px rgba(245, 179, 1, 0.6))' } : {}} />
                    <span>Bulk Order</span>
                  </button>
                  <button className="quick-link-btn" style={{ position: 'relative' }} onClick={() => { window.history.pushState({}, '', '/events'); setCurrentPath('/events'); window.scrollTo(0, 0); }}>
                    {DIWALI_THEME && <span className="festive-pill-badge" style={{ position: 'absolute', top: '-6px', right: '-4px', fontSize: '8.5px', padding: '1px 5px', zIndex: 2 }}>Festive</span>}
                    <img src="/assets/icons/events.svg" alt="Events" className="quick-link-icon" style={DIWALI_THEME ? { filter: 'drop-shadow(0 0 6px rgba(245, 179, 1, 0.6))' } : {}} />
                    <span>Events</span>
                  </button>
                </div>
              </section>

              {/* Focused Contact Support + Community Links Block */}
              <div
                className="explore-block-2"
                style={{
                  marginTop: '14px',
                  borderRadius: '20px',
                  padding: '16px 18px',
                  background: 'linear-gradient(135deg, #0b1120 0%, #172554 58%, #1e3a8a 100%)',
                  color: '#ffffff',
                  border: '1.5px solid rgba(250, 204, 21, 0.55)',
                  boxShadow: '0 14px 32px rgba(11, 17, 32, 0.28), 0 0 0 3px rgba(30, 58, 138, 0.14)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '17px' }}>⭐</span>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '900', color: '#ffffff', letterSpacing: '-0.2px' }}>
                      Contact support
                    </h3>
                  </div>
                  <span style={{
                    fontSize: '10px',
                    fontWeight: '800',
                    padding: '3px 9px',
                    borderRadius: '999px',
                    background: 'rgba(250, 204, 21, 0.18)',
                    border: '1px solid rgba(250, 204, 21, 0.45)',
                    color: '#fde047',
                    textTransform: 'uppercase',
                    letterSpacing: '0.4px'
                  }}>
                    Priority Desk
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', fontSize: '13.5px', fontWeight: '700' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '7px 10px', borderRadius: '11px', background: 'rgba(255,255,255,0.08)' }}>
                    <a
                      href="tel:+919167788773"
                      style={{ color: '#ffffff', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                    >
                      <span>📞</span>
                      <span>9167788773</span>
                    </a>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <a
                        href="tel:+919167788773"
                        style={{ padding: '4px 9px', borderRadius: '999px', background: 'rgba(255,255,255,0.14)', color: '#fff', textDecoration: 'none', fontSize: '11.5px', fontWeight: '800' }}
                      >
                        Call ↗
                      </a>
                      <a
                        href="https://wa.me/919167788773"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ padding: '4px 9px', borderRadius: '999px', background: '#16a34a', color: '#fff', textDecoration: 'none', fontSize: '11.5px', fontWeight: '800' }}
                      >
                        💬 Chat ↗
                      </a>
                    </div>
                  </div>
                  <a
                    href="mailto:Caseilyretail@gmail.com"
                    style={{ color: '#ffffff', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '7px 10px', borderRadius: '11px', background: 'rgba(255,255,255,0.08)' }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0, wordBreak: 'break-all' }}>
                      <span>✉️</span>
                      <span>Caseilyretail@gmail.com</span>
                    </span>
                    <span style={{ fontSize: '12px', opacity: 0.8, flexShrink: 0 }}>Email ↗</span>
                  </a>
                  <a
                    href="mailto:Caseilyretail@zohomail.in"
                    style={{ color: '#ffffff', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '7px 10px', borderRadius: '11px', background: 'rgba(255,255,255,0.08)' }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0, wordBreak: 'break-all' }}>
                      <span>📩</span>
                      <span>Caseilyretail@zohomail.in</span>
                    </span>
                    <span style={{ fontSize: '12px', opacity: 0.8, flexShrink: 0 }}>Mail ↗</span>
                  </a>
                </div>

                {/* Redirectable Official Social & Community Links */}
                <div style={{ paddingTop: '6px', borderTop: '1px solid rgba(255,255,255,0.14)' }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: 'rgba(255,255,255,0.72)', textTransform: 'uppercase', letterSpacing: '0.45px', marginBottom: '8px' }}>
                    Connect With Us
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    <a
                      href="https://www.snapchat.com/add/caseilyplus?share_id=qgj21tsI0Uo&locale=en-IN"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: '11px', background: 'rgba(254, 240, 138, 0.16)', border: '1px solid rgba(253, 224, 71, 0.35)', color: '#fef08a', textDecoration: 'none', fontSize: '12px', fontWeight: '800' }}
                    >
                      <span>👻 Snapchat</span>
                      <span>↗</span>
                    </a>
                    <a
                      href="https://whatsapp.com/channel/0029VbApzgg9cDDUfdHPdQ2z"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: '11px', background: 'rgba(34, 197, 94, 0.18)', border: '1px solid rgba(74, 222, 128, 0.35)', color: '#86efac', textDecoration: 'none', fontSize: '12px', fontWeight: '800' }}
                    >
                      <span>💬 WA Channel</span>
                      <span>↗</span>
                    </a>
                    <a
                      href="https://aratt.ai/@caseilyplusstore"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px', padding: '8px 10px', borderRadius: '11px', background: 'rgba(147, 197, 253, 0.16)', border: '1px solid rgba(147, 197, 253, 0.35)', color: '#bfdbfe', textDecoration: 'none', fontSize: '11.5px', fontWeight: '800' }}
                    >
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>💠 Arattai <span style={{ opacity: 0.9 }}>@caseilyplus</span></span>
                      <span>↗</span>
                    </a>
                    <a
                      href="https://youtube.com/@caseilyplus?si=xf7BuOeAD7c1zqKd"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 10px', borderRadius: '11px', background: 'rgba(248, 113, 113, 0.18)', border: '1px solid rgba(252, 165, 165, 0.35)', color: '#fecaca', textDecoration: 'none', fontSize: '12px', fontWeight: '800' }}
                    >
                      <span>▶️ YouTube</span>
                      <span>↗</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Suggestion Box Card (Reflected directly in Admin Panel) */}
              <div
                className="apple-glass-card explore-block-3"
                style={{
                  marginTop: '12px',
                  borderRadius: '18px',
                  padding: '14px 16px'
                }}
              >
                <div
                  onClick={() => setSuggestionBoxOpen(o => !o)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '38px', height: '38px', borderRadius: '12px', background: 'linear-gradient(135deg, #0b1120, #1e3a8a)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>💡</div>
                    <div>
                      <div style={{ fontSize: '14.5px', fontWeight: '800', color: 'var(--ink-strong)' }}>Suggestion Box</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--ink-muted)', fontWeight: '600', marginTop: '1px' }}>Share ideas, feedback or requests with us</div>
                    </div>
                  </div>
                  <span style={{ fontSize: '16px', color: '#1e3a8a', fontWeight: '800', transform: suggestionBoxOpen ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s ease' }}>→</span>
                </div>

                {suggestionBoxOpen && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault()
                      if (!suggestionForm.message.trim()) return
                      setSuggestionSubmitting(true)
                      try {
                        const res = await fetch(`${API_URL || ''}/api/suggestions`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            name: suggestionForm.name || currentUser?.name || 'Caseily Member',
                            contact: suggestionForm.contact || currentUser?.phone || '',
                            message: suggestionForm.message
                          })
                        })
                        if (!res.ok) throw new Error('Could not send suggestion')
                        setSuggestionForm({ name: '', contact: '', message: '' })
                        setSuggestionBoxOpen(false)
                        showWallToast('✓ Suggestion sent! Thank you for the feedback')
                        window.dispatchEvent(new Event('caseily_notifications_updated'))
                      } catch {
                        showWallToast('Failed to send suggestion. Please try again.')
                      } finally {
                        setSuggestionSubmitting(false)
                      }
                    }}
                    style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '10px' }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <input
                        type="text"
                        placeholder={currentUser?.name || 'Your Name (optional)'}
                        value={suggestionForm.name}
                        onChange={e => setSuggestionForm(f => ({ ...f, name: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '11px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '12.5px', outline: 'none' }}
                      />
                      <input
                        type="text"
                        placeholder="Phone / Email (optional)"
                        value={suggestionForm.contact}
                        onChange={e => setSuggestionForm(f => ({ ...f, contact: e.target.value }))}
                        style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '11px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '12.5px', outline: 'none' }}
                      />
                    </div>
                    <textarea
                      rows={3}
                      required
                      placeholder="Write your suggestion, product idea, or feedback..."
                      value={suggestionForm.message}
                      onChange={e => setSuggestionForm(f => ({ ...f, message: e.target.value }))}
                      style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical', outline: 'none' }}
                    />
                    <button
                      type="submit"
                      disabled={suggestionSubmitting}
                      style={{
                        padding: '10px 16px',
                        borderRadius: '999px',
                        background: 'linear-gradient(135deg, #0b1120 0%, #172554 55%, #1e3a8a 100%)',
                        color: '#ffffff',
                        fontWeight: '800',
                        fontSize: '13.5px',
                        border: 'none',
                        cursor: suggestionSubmitting ? 'not-allowed' : 'pointer',
                        opacity: suggestionSubmitting ? 0.65 : 1
                      }}
                    >
                      {suggestionSubmitting ? 'Sending...' : 'Submit Suggestion'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : currentPath === '/profile' ? (
        (() => {
          if (!currentUser) {
            return (
              <div key="profile-guest-view" className={pageTransitionClass} style={{ minHeight: '100vh', background: 'var(--bg-default)', padding: '60px 20px 120px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="apple-glass-card" style={{ maxWidth: '380px', width: '100%', borderRadius: '24px', padding: '28px 22px', textAlign: 'center' }}>
                  <div style={{ fontSize: '36px', marginBottom: '10px' }}>👤</div>
                  <h2 style={{ margin: '0 0 6px', fontSize: '20px', fontWeight: '900', color: 'var(--ink-strong)' }}>Sign in to view Profile</h2>
                  <p style={{ margin: '0 0 18px', fontSize: '13.5px', color: 'var(--ink-muted)' }}>Access your orders, Caseily Assure Warranty, Loyalty Rewards, and setup.</p>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setShowAuthModal(true); }}
                    style={{ width: '100%', padding: '12px', borderRadius: '999px', background: 'linear-gradient(135deg, #0b1120, #1e3a8a)', color: '#fff', fontWeight: '800', fontSize: '14.5px', border: 'none', cursor: 'pointer' }}
                  >
                    Log In / Sign Up
                  </button>
                </div>
              </div>
            );
          }

          const displayName = currentUser.name || 'Caseily Member';
          const userEmoji = currentUser.emoji || '😎';
          const lockedUsername = (currentUser.username || '').trim().replace(/^@/, '').toLowerCase();
          const hasLockedUsername = Boolean(lockedUsername);
          const handleText = '@' + (lockedUsername || displayName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'member');
          const { streak: userStreak, postedToday, userPostsCount } = computeDailyPostingStreak(insidersPosts, currentUser);
          const userFollowers = Number(currentUser.followers_count ?? currentUser.followers ?? 0);
          const userOrders = Number(currentUser.orders_count ?? currentUser.ordersCount ?? 0);

          const saveProfileChanges = async (e) => {
            e.preventDefault();
            setProfileEditError('');
            const nextName = profileEditDraft.name.trim() || displayName;
            const claimedHandle = hasLockedUsername
              ? lockedUsername
              : profileEditDraft.username.trim().replace(/^@/, '').toLowerCase();
            const nextEmoji = profileEditDraft.emoji || userEmoji;
            const parsedDevices = profileEditDraft.devicesText
              .split(',')
              .map(d => d.trim())
              .filter(Boolean);

            const updatedPayload = {
              id: currentUser.id,
              phone: currentUser.phone,
              name: nextName,
              username: claimedHandle,
              emoji: nextEmoji,
              email: profileEditDraft.email,
              phone_brand: profileEditDraft.phone_brand,
              phone_model: profileEditDraft.phone_model,
              location: profileEditDraft.location,
              instagram_id: profileEditDraft.instagram_id
            };

            try {
              const res = await fetch(`${API_URL || ''}/api/auth/profile`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedPayload)
              });
              if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                setProfileEditError(err.detail || 'Could not update profile');
                return;
              }
              const fresh = await res.json();
              setCurrentUser(fresh);
            } catch {
              setCurrentUser(prev => prev ? { ...prev, ...updatedPayload } : prev);
            }
            if (parsedDevices.length > 0) {
              setProfileDevices(parsedDevices);
              try { localStorage.setItem('caseily_profile_devices', JSON.stringify(parsedDevices)); } catch {}
            }
            showWallToast('✓ Profile updated!');
            setActiveProfileSheet(null);
          };

          return (
            <div key="profile-user-view" className={pageTransitionClass} style={{ minHeight: '100vh', background: 'var(--bg-default)', position: 'relative', zIndex: 1, paddingBottom: '115px' }}>
              {/* Top Royal-Blue Brand Header */}
              <header
                style={{
                  background: 'linear-gradient(90deg, #0b1120 0%, #172554 50%, #1e3a8a 100%)',
                  padding: '10px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  color: '#ffffff',
                  boxShadow: '0 4px 16px rgba(15, 23, 42, 0.32)'
                }}
              >
                <button
                  type="button"
                  onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/'); window.scrollTo(0, 0); }}
                  aria-label="Home"
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '10px',
                    background: 'rgba(255, 255, 255, 0.16)',
                    border: '1px solid rgba(255, 255, 255, 0.3)',
                    color: '#fff',
                    fontWeight: '900',
                    fontSize: '17px',
                    fontFamily: '"Plus Jakarta Sans", sans-serif',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer'
                  }}
                >
                  C
                </button>
                <div style={{ display: 'flex', alignItems: 'baseline', userSelect: 'none' }}>
                  <span style={{ color: '#ffffff', fontWeight: 900, fontSize: '18px', fontFamily: '"Plus Jakarta Sans", sans-serif', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                    CASEILY
                  </span>
                  <span style={{ color: 'rgba(255, 255, 255, 0.88)', fontWeight: 400, fontSize: '16px', fontFamily: '"Plus Jakarta Sans", sans-serif', marginLeft: '1px' }}>
                    insider
                  </span>
                </div>
                <div style={{ width: '32px' }} />
              </header>

              <div style={{ maxWidth: '460px', margin: '0 auto', padding: '16px 16px 0', boxSizing: 'border-box' }}>
                {/* ── HERO USER CARD (Matching reference) ── */}
                <div
                  className="explore-block-1"
                  style={{
                    borderRadius: '22px',
                    overflow: 'hidden',
                    boxShadow: '0 14px 32px rgba(30, 64, 175, 0.24)',
                    marginBottom: '18px',
                    border: '1px solid rgba(255, 255, 255, 0.28)'
                  }}
                >
                  {/* Top Blue Profile Section */}
                  <div
                    style={{
                      background: 'linear-gradient(135deg, #0b1120 0%, #172554 55%, #1e3a8a 100%)',
                      padding: '18px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      color: '#ffffff'
                    }}
                  >
                    {/* Emoji Profile Avatar */}
                    <div
                      onClick={() => {
                        setProfileEditError('');
                        setProfileEditDraft({
                          name: displayName,
                          username: lockedUsername,
                          emoji: userEmoji,
                          email: currentUser.email || '',
                          phone_brand: currentUser.phone_brand || '',
                          phone_model: currentUser.phone_model || '',
                          location: currentUser.location || '',
                          instagram_id: currentUser.instagram_id || '',
                          devicesText: profileDevices.join(', ')
                        });
                        setActiveProfileSheet('edit');
                      }}
                      title="Tap to change profile emoji"
                      style={{
                        width: '62px',
                        height: '62px',
                        borderRadius: '50%',
                        border: '2.5px solid #22c55e',
                        background: 'linear-gradient(180deg, #1e3a8a 0%, #0f172a 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        fontSize: '30px',
                        cursor: 'pointer',
                        boxShadow: '0 4px 14px rgba(15, 23, 42, 0.35)'
                      }}
                    >
                      {userEmoji}
                    </div>

                    {/* Name + Green Verified Tick + Handle */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <h2 style={{ margin: 0, fontSize: '17.5px', fontWeight: '800', color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {displayName}
                        </h2>
                        <span
                          title="Verified Insider"
                          style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '50%',
                            background: '#22c55e',
                            color: '#ffffff',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '11px',
                            fontWeight: '900',
                            flexShrink: 0,
                            boxShadow: '0 0 0 2px rgba(255,255,255,0.22)'
                          }}
                        >
                          ✓
                        </span>
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'rgba(255, 255, 255, 0.9)', fontWeight: '600', marginTop: '2px' }}>
                        {handleText}
                      </div>
                    </div>

                    {/* Edit Profile Frosted Pill */}
                    <button
                      type="button"
                      onClick={() => {
                        setProfileEditError('');
                        setProfileEditDraft({
                          name: displayName,
                          username: lockedUsername,
                          emoji: userEmoji,
                          email: currentUser.email || '',
                          phone_brand: currentUser.phone_brand || '',
                          phone_model: currentUser.phone_model || '',
                          location: currentUser.location || '',
                          instagram_id: currentUser.instagram_id || '',
                          devicesText: profileDevices.join(', ')
                        });
                        setActiveProfileSheet('edit');
                      }}
                      style={{
                        background: 'rgba(255, 255, 255, 0.24)',
                        backdropFilter: 'blur(10px)',
                        WebkitBackdropFilter: 'blur(10px)',
                        border: '1px solid rgba(255, 255, 255, 0.42)',
                        color: '#ffffff',
                        borderRadius: '999px',
                        padding: '6px 12px',
                        fontSize: '11.5px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        flexShrink: 0
                      }}
                    >
                      Edit Profile
                    </button>
                  </div>

                  {/* Bottom Stats Row (Posts | Followers | Orders) */}
                  <div
                    style={{
                      background: 'linear-gradient(180deg, #0b1120 0%, #172554 100%)',
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr 1fr',
                      padding: '12px 8px',
                      color: '#ffffff',
                      textAlign: 'center'
                    }}
                  >
                    <div style={{ borderRight: '1px solid rgba(255,255,255,0.22)' }}>
                      <div style={{ fontSize: '17px', fontWeight: '900', lineHeight: 1.2 }}>{userPostsCount}</div>
                      <div style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.85)', fontWeight: '500', marginTop: '2px' }}>Posts</div>
                    </div>
                    <div style={{ borderRight: '1px solid rgba(255,255,255,0.22)' }}>
                      <div style={{ fontSize: '17px', fontWeight: '900', lineHeight: 1.2 }}>{userFollowers}</div>
                      <div style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.85)', fontWeight: '500', marginTop: '2px' }}>Followers</div>
                    </div>
                    <div
                      onClick={() => { window.history.pushState({}, '', '/track-order'); setCurrentPath('/track-order'); window.scrollTo(0, 0); }}
                      style={{ cursor: 'pointer' }}
                    >
                      <div style={{ fontSize: '17px', fontWeight: '900', lineHeight: 1.2 }}>{userOrders}</div>
                      <div style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.85)', fontWeight: '500', marginTop: '2px' }}>Orders</div>
                    </div>
                  </div>

                  {/* Daily Posting Streak Motivational Banner */}
                  <div
                    style={{
                      background: userStreak > 0
                        ? 'linear-gradient(90deg, rgba(234,88,12,0.92) 0%, rgba(245,158,11,0.9) 100%)'
                        : 'linear-gradient(90deg, #172554 0%, #1e3a8a 100%)',
                      borderTop: '1px solid rgba(255,255,255,0.18)',
                      padding: '10px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      color: '#ffffff'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                      <span style={{ fontSize: '20px', lineHeight: 1 }}>🔥</span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13.5px', fontWeight: '900', lineHeight: 1.2 }}>
                          {userStreak} Day Post Streak
                        </div>
                        <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.9)', marginTop: '2px' }}>
                          {postedToday
                            ? 'Streak active today! Post tomorrow to keep the fire going'
                            : userStreak > 0
                              ? 'Post today to extend your daily streak!'
                              : 'Post daily to build your 🔥 streak & stand out!'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        window.history.pushState({}, '', '/')
                        setCurrentPath('/')
                        setCreatePostExpanded(true)
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '999px',
                        background: 'rgba(255,255,255,0.22)',
                        border: '1px solid rgba(255,255,255,0.4)',
                        color: '#ffffff',
                        fontSize: '11.5px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        flexShrink: 0
                      }}
                    >
                      + Post
                    </button>
                  </div>
                </div>

                {/* ── MEMBER INFO & DEVICES ── */}
                <div className="explore-block-2" style={{ marginBottom: '18px' }}>
                  {(currentUser.email || currentUser.phone_brand || currentUser.phone_model || currentUser.location || currentUser.instagram_id) && (
                    <div style={{ background: 'var(--bg-card)', borderRadius: '18px', padding: '12px 14px', border: '1px solid var(--border)', marginBottom: '12px', display: 'flex', flexWrap: 'wrap', gap: '8px', fontSize: '12px', fontWeight: '700', color: 'var(--ink-strong)' }}>
                      {(currentUser.phone_brand || currentUser.phone_model) && (
                        <span style={{ padding: '4px 10px', borderRadius: '999px', background: 'var(--bg-secondary)' }}>
                          📱 {[currentUser.phone_brand, currentUser.phone_model].filter(Boolean).join(' ')}
                        </span>
                      )}
                      {currentUser.location && (
                        <span style={{ padding: '4px 10px', borderRadius: '999px', background: 'var(--bg-secondary)' }}>📍 {currentUser.location}</span>
                      )}
                      {currentUser.instagram_id && (
                        <span style={{ padding: '4px 10px', borderRadius: '999px', background: 'var(--bg-secondary)' }}>📸 @{currentUser.instagram_id}</span>
                      )}
                      {currentUser.email && (
                        <span style={{ padding: '4px 10px', borderRadius: '999px', background: 'var(--bg-secondary)' }}>✉️ {currentUser.email}</span>
                      )}
                    </div>
                  )}
                  <h3 style={{ margin: '0 0 10px 2px', fontSize: '15px', fontWeight: '800', color: 'var(--ink-strong)' }}>
                    My Setup &amp; Devices
                  </h3>
                  <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', scrollbarWidth: 'none' }}>
                    {profileDevices.map((dev, idx) => {
                      const lower = dev.toLowerCase();
                      const icon = lower.includes('watch') ? '⌚' : (lower.includes('pod') || lower.includes('bud') ? '🎧' : '📱');
                      return (
                        <div
                          key={idx}
                          onClick={() => {
                            setProfileEditError('');
                            setProfileEditDraft({
                              name: displayName,
                              username: lockedUsername,
                              emoji: userEmoji,
                              email: currentUser.email || '',
                              phone_brand: currentUser.phone_brand || '',
                              phone_model: currentUser.phone_model || '',
                              location: currentUser.location || '',
                              instagram_id: currentUser.instagram_id || '',
                              devicesText: profileDevices.join(', ')
                            });
                            setActiveProfileSheet('edit');
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: theme === 'dark' ? 'rgba(59, 130, 246, 0.16)' : '#eff6ff',
                            border: theme === 'dark' ? '1px solid rgba(96, 165, 250, 0.3)' : '1px solid #bfdbfe',
                            color: theme === 'dark' ? '#bfdbfe' : '#1e3a8a',
                            padding: '6px 12px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: '700',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                            cursor: 'pointer'
                          }}
                        >
                          <span>{icon}</span>
                          <span>{dev}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ── ACTION PILL ROWS ── */}
                <div className="explore-block-3" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {/* 1. My Orders & Tracking */}
                  <button
                    type="button"
                    onClick={() => { window.history.pushState({}, '', '/track-order'); setCurrentPath('/track-order'); window.scrollTo(0, 0); }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '7px 16px 7px 8px',
                      borderRadius: '999px',
                      background: theme === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#ffffff',
                      border: theme === 'dark' ? '1px solid rgba(96, 165, 250, 0.24)' : '1px solid #bfdbfe',
                      boxShadow: '0 3px 10px rgba(15, 23, 42, 0.04)',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <span style={{ width: '38px', height: '38px', borderRadius: '50%', background: '#1d4ed8', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
                    </span>
                    <span style={{ flex: 1, fontSize: '14.5px', fontWeight: '700', color: 'var(--ink-strong)' }}>My Orders &amp; Tracking</span>
                    <span style={{ color: 'var(--ink-faint)', fontSize: '18px', fontWeight: '500' }}>›</span>
                  </button>

                  {/* 2. Caseily Assure Warranty */}
                  <button
                    type="button"
                    onClick={() => setActiveProfileSheet('warranty')}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '7px 16px 7px 8px',
                      borderRadius: '999px',
                      background: theme === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#ffffff',
                      border: theme === 'dark' ? '1px solid rgba(96, 165, 250, 0.24)' : '1px solid #bfdbfe',
                      boxShadow: '0 3px 10px rgba(15, 23, 42, 0.04)',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <span style={{ width: '38px', height: '38px', borderRadius: '50%', background: '#1d4ed8', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><polyline points="9 12 11 14 15 10"></polyline></svg>
                    </span>
                    <span style={{ flex: 1, fontSize: '14.5px', fontWeight: '700', color: 'var(--ink-strong)' }}>Caseily Assure Warranty</span>
                    <span style={{ color: 'var(--ink-faint)', fontSize: '18px', fontWeight: '500' }}>›</span>
                  </button>

                  {/* 3. Loyalty Rewards */}
                  <button
                    type="button"
                    onClick={() => { window.history.pushState({}, '', '/loyalty-points'); setCurrentPath('/loyalty-points'); window.scrollTo(0, 0); }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '7px 16px 7px 8px',
                      borderRadius: '999px',
                      background: theme === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#ffffff',
                      border: theme === 'dark' ? '1px solid rgba(96, 165, 250, 0.24)' : '1px solid #bfdbfe',
                      boxShadow: '0 3px 10px rgba(15, 23, 42, 0.04)',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <span style={{ width: '38px', height: '38px', borderRadius: '50%', background: '#1d4ed8', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 12 20 22 4 22 4 12"></polyline><rect x="2" y="7" width="20" height="5"></rect><line x1="12" y1="22" x2="12" y2="7"></line><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path></svg>
                    </span>
                    <span style={{ flex: 1, fontSize: '14.5px', fontWeight: '700', color: 'var(--ink-strong)' }}>Loyalty Rewards</span>
                    <span style={{ color: 'var(--ink-faint)', fontSize: '18px', fontWeight: '500' }}>›</span>
                  </button>

                  {/* 4. Split Row: Saved Items & Comp Items */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setActiveProfileSheet('saved')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '7px 12px 7px 8px',
                        borderRadius: '999px',
                        background: theme === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#ffffff',
                        border: theme === 'dark' ? '1px solid rgba(96, 165, 250, 0.24)' : '1px solid #bfdbfe',
                        boxShadow: '0 3px 10px rgba(15, 23, 42, 0.04)',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <span style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#1d4ed8', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                      </span>
                      <span style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--ink-strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Saved Items</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveProfileSheet('compare')}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '7px 12px 7px 8px',
                        borderRadius: '999px',
                        background: theme === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#ffffff',
                        border: theme === 'dark' ? '1px solid rgba(96, 165, 250, 0.24)' : '1px solid #bfdbfe',
                        boxShadow: '0 3px 10px rgba(15, 23, 42, 0.04)',
                        cursor: 'pointer',
                        textAlign: 'left'
                      }}
                    >
                      <span style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#1d4ed8', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.2"></rect><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.2"></rect><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2"></rect><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.2"></rect></svg>
                      </span>
                      <span style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--ink-strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Comp Items</span>
                    </button>
                  </div>

                  {/* 5. Account Settings */}
                  <button
                    type="button"
                    onClick={() => setActiveProfileSheet('settings')}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '7px 16px 7px 8px',
                      borderRadius: '999px',
                      background: theme === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#ffffff',
                      border: theme === 'dark' ? '1px solid rgba(96, 165, 250, 0.24)' : '1px solid #bfdbfe',
                      boxShadow: '0 3px 10px rgba(15, 23, 42, 0.04)',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <span style={{ width: '38px', height: '38px', borderRadius: '50%', background: '#1d4ed8', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
                    </span>
                    <span style={{ flex: 1, fontSize: '14.5px', fontWeight: '700', color: 'var(--ink-strong)' }}>Account Settings</span>
                    <span style={{ color: 'var(--ink-faint)', fontSize: '18px', fontWeight: '500' }}>›</span>
                  </button>

                  {/* 6. Log Out */}
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentUser(null);
                      setActiveProfileSheet(null);
                      window.history.pushState({}, '', '/');
                      setCurrentPath('/');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '7px 16px 7px 8px',
                      borderRadius: '999px',
                      background: theme === 'dark' ? 'rgba(30, 41, 59, 0.6)' : '#ffffff',
                      border: theme === 'dark' ? '1px solid rgba(96, 165, 250, 0.24)' : '1px solid #bfdbfe',
                      boxShadow: '0 3px 10px rgba(15, 23, 42, 0.04)',
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <span style={{ width: '38px', height: '38px', borderRadius: '50%', background: '#1d4ed8', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                    </span>
                    <span style={{ flex: 1, fontSize: '14.5px', fontWeight: '700', color: theme === 'dark' ? '#fca5a5' : '#7f1d1d' }}>Log Out</span>
                  </button>
                </div>
              </div>

              {/* Interactive Profile Sub-Sheet Modal */}
              {activeProfileSheet && (
                <div
                  onClick={() => setActiveProfileSheet(null)}
                  style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0, 0, 0, 0.55)',
                    backdropFilter: 'blur(6px)',
                    zIndex: 100000,
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                    padding: '16px 16px 96px'
                  }}
                >
                  <div
                    onClick={e => e.stopPropagation()}
                    className="apple-glass-card"
                    style={{
                      width: '100%',
                      maxWidth: '420px',
                      borderRadius: '24px',
                      padding: '20px',
                      background: 'var(--bg-card)',
                      boxShadow: '0 20px 50px rgba(0, 0, 0, 0.35)'
                    }}
                  >
                    {activeProfileSheet === 'edit' && (
                      <form onSubmit={saveProfileChanges} style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '72vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: 'var(--ink-strong)' }}>Edit Profile &amp; Emoji</h3>
                          <button type="button" onClick={() => setActiveProfileSheet(null)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: 'var(--ink-muted)' }}>✕</button>
                        </div>
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--ink-muted)', marginBottom: '6px' }}>Select Profile Emoji</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                            {PROFILE_EMOJIS.map(em => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => setProfileEditDraft(d => ({ ...d, emoji: em }))}
                                style={{
                                  width: '36px',
                                  height: '36px',
                                  borderRadius: '10px',
                                  border: profileEditDraft.emoji === em ? '2px solid #22c55e' : '1px solid var(--border)',
                                  background: profileEditDraft.emoji === em ? 'rgba(34, 197, 94, 0.14)' : 'var(--bg-secondary)',
                                  fontSize: '18px',
                                  cursor: 'pointer'
                                }}
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                        </div>
                        {profileEditError && (
                          <div style={{ padding: '8px 10px', borderRadius: '10px', background: '#fee2e2', color: '#dc2626', fontSize: '12.5px', fontWeight: '700' }}>
                            {profileEditError}
                          </div>
                        )}
                        <input type="text" value={profileEditDraft.name} onChange={e => setProfileEditDraft(d => ({ ...d, name: e.target.value }))} placeholder="Display name" style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '13.5px' }} />
                        {hasLockedUsername ? (
                          <div style={{ padding: '9px 12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: 0.8 }}>
                            <span style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--ink-strong)' }}>@{lockedUsername}</span>
                            <span style={{ fontSize: '11px', fontWeight: '800', color: '#16a34a', background: 'rgba(34,197,94,0.14)', padding: '2px 8px', borderRadius: '999px' }}>🔒 Locked Unique ID</span>
                          </div>
                        ) : (
                          <div>
                            <input type="text" value={profileEditDraft.username} onChange={e => setProfileEditDraft(d => ({ ...d, username: e.target.value.replace(/\s+/g, '').toLowerCase() }))} placeholder="Claim unique @username (locks once saved)" style={{ width: '100%', boxSizing: 'border-box', padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '13.5px' }} />
                            <div style={{ fontSize: '11px', color: 'var(--ink-muted)', marginTop: '4px', paddingLeft: '4px' }}>🔒 Once saved, your unique username is permanently locked to you.</div>
                          </div>
                        )}
                        <input type="email" value={profileEditDraft.email} onChange={e => setProfileEditDraft(d => ({ ...d, email: e.target.value }))} placeholder="Email ID" style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '13.5px' }} />
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                          <input type="text" value={profileEditDraft.phone_brand} onChange={e => setProfileEditDraft(d => ({ ...d, phone_brand: e.target.value }))} placeholder="Phone Company (e.g. Apple)" style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '13px' }} />
                          <input type="text" value={profileEditDraft.phone_model} onChange={e => setProfileEditDraft(d => ({ ...d, phone_model: e.target.value }))} placeholder="Phone Model (e.g. 16 Pro)" style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '13px' }} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                          <input type="text" value={profileEditDraft.location} onChange={e => setProfileEditDraft(d => ({ ...d, location: e.target.value }))} placeholder="Location / City" style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '13px' }} />
                          <input type="text" value={profileEditDraft.instagram_id} onChange={e => setProfileEditDraft(d => ({ ...d, instagram_id: e.target.value }))} placeholder="Instagram ID" style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '13px' }} />
                        </div>
                        <input type="text" value={profileEditDraft.devicesText} onChange={e => setProfileEditDraft(d => ({ ...d, devicesText: e.target.value }))} placeholder="Devices (comma separated)" style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', color: 'var(--ink-strong)', fontSize: '13.5px' }} />
                        <button type="submit" style={{ padding: '11px', borderRadius: '999px', background: '#172554', color: '#fff', fontWeight: '800', fontSize: '14px', border: 'none', cursor: 'pointer' }}>Save Profile Updates</button>
                      </form>
                    )}

                    {activeProfileSheet === 'warranty' && (
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                          <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: 'var(--ink-strong)' }}>🛡️ Caseily Assure Warranty</h3>
                          <button type="button" onClick={() => setActiveProfileSheet(null)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: 'var(--ink-muted)' }}>✕</button>
                        </div>
                        <p style={{ margin: '0 0 12px', fontSize: '13.5px', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
                          Your Caseily silicon &amp; MagSafe cases are backed by hassle-free replacement coverage for yellowing, peeling, or manufacturing defects.
                        </p>
                        <button
                          type="button"
                          onClick={() => { setActiveProfileSheet(null); window.open('https://wa.me/919167788773?text=Hi%20Caseily%20Support%2C%20I%20would%20like%20to%20check%20my%20Caseily%20Assure%20Warranty.', '_blank'); }}
                          style={{ width: '100%', padding: '11px', borderRadius: '999px', background: '#1d4ed8', color: '#fff', fontWeight: '800', fontSize: '14px', border: 'none', cursor: 'pointer' }}
                        >
                          Claim / Verify via Support →
                        </button>
                      </div>
                    )}

                    {(activeProfileSheet === 'saved' || activeProfileSheet === 'compare') && (
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                          <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: 'var(--ink-strong)' }}>
                            {activeProfileSheet === 'saved' ? '🔖 Saved Items' : '⊞ Comp Items'}
                          </h3>
                          <button type="button" onClick={() => setActiveProfileSheet(null)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: 'var(--ink-muted)' }}>✕</button>
                        </div>
                        <p style={{ margin: '0 0 14px', fontSize: '13.5px', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
                          {activeProfileSheet === 'saved'
                            ? 'Browse and bookmark your favorite iPhone cases, MagSafe accessories, and tech drops in the catalog.'
                            : 'Compare drop protection, MagSafe strength, and silicone finishes side by side.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => { setActiveProfileSheet(null); window.history.pushState({}, '', '/shop'); setCurrentPath('/shop'); window.scrollTo(0, 0); }}
                          style={{ width: '100%', padding: '11px', borderRadius: '999px', background: '#1d4ed8', color: '#fff', fontWeight: '800', fontSize: '14px', border: 'none', cursor: 'pointer' }}
                        >
                          Explore Caseily Shop →
                        </button>
                      </div>
                    )}

                    {activeProfileSheet === 'settings' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '800', color: 'var(--ink-strong)' }}>⚙️ Account Settings</h3>
                          <button type="button" onClick={() => setActiveProfileSheet(null)} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', color: 'var(--ink-muted)' }}>✕</button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')}
                          style={{ padding: '11px 14px', borderRadius: '14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--ink-strong)', fontWeight: '700', fontSize: '14px', textAlign: 'left', cursor: 'pointer' }}
                        >
                          {theme === 'light' ? '🌙 Switch to Dark Mode' : '☀️ Switch to Light Mode'}
                        </button>
                        <button
                          type="button"
                          onClick={() => { setActiveProfileSheet(null); translateToHindi(); }}
                          style={{ padding: '11px 14px', borderRadius: '14px', background: 'var(--bg-secondary)', border: '1px solid var(--border)', color: 'var(--ink-strong)', fontWeight: '700', fontSize: '14px', textAlign: 'left', cursor: 'pointer' }}
                        >
                          🌐 Change Language (Hindi / English)
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })()
      ) : (
      <>
      <div id="track" key="home-view" className={pageTransitionClass} style={{ backgroundColor: 'transparent', position: 'relative', zIndex: 1 }}>
        {/* ─── DARK-BLUE HEADER + SPOTLIGHT STORY CARDS (Unified Navy Palette) ─── */}
        <header
          style={{
            background: 'radial-gradient(circle at 18% 15%, rgba(30, 58, 138, 0.45), transparent 55%), radial-gradient(circle at 85% 25%, rgba(23, 37, 84, 0.4), transparent 50%), linear-gradient(165deg, #0b1120 0%, #172554 55%, #1e3a8a 100%)',
            padding: '14px 0 38px',
            position: 'relative',
            zIndex: (showNotifDropdown || siteSearchFocused) ? 80 : 10,
            color: '#ffffff'
          }}
        >
          <div style={{ maxWidth: '460px', margin: '0 auto', padding: '0 16px', boxSizing: 'border-box' }}>
            {/* Top Bar: Left [Theme Toggle Circle + CASEILYinsider] | Right [Bell Pill + Search Circle] */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: siteSearchFocused ? '10px' : '14px', position: 'relative' }}>
              {/* Left Cluster: Theme Circle + Brand Title */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <button
                  type="button"
                  onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')}
                  aria-label="Toggle theme"
                  title="Toggle Theme"
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    background: 'rgba(255, 255, 255, 0.14)',
                    border: '1px solid rgba(255, 255, 255, 0.22)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                    cursor: 'pointer',
                    padding: 0,
                    color: theme === 'dark' ? '#FDE047' : '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    transition: 'transform 0.18s ease'
                  }}
                >
                  {theme === 'light' ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
                    </svg>
                  ) : (
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="5"></circle>
                      <line x1="12" y1="1" x2="12" y2="3"></line>
                      <line x1="12" y1="21" x2="12" y2="23"></line>
                      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                      <line x1="1" y1="12" x2="3" y2="12"></line>
                      <line x1="21" y1="12" x2="23" y2="12"></line>
                      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
                    </svg>
                  )}
                </button>

                <div
                  onClick={() => { window.history.pushState({}, '', '/'); setCurrentPath('/'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    cursor: 'pointer',
                    userSelect: 'none',
                    overflow: 'hidden',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <span style={{ color: '#ffffff', fontWeight: 900, fontSize: '18px', fontFamily: '"Plus Jakarta Sans", sans-serif', textTransform: 'uppercase', letterSpacing: '0.3px' }}>
                    CASEILY
                  </span>
                  <span style={{ color: 'rgba(255, 255, 255, 0.85)', fontWeight: 500, fontSize: '16px', fontFamily: '"Plus Jakarta Sans", sans-serif', marginLeft: '1px' }}>
                    insider
                  </span>
                </div>
              </div>

              {/* Right Cluster: Notifications Pill (🔔 count) + Search Circle (🔍) */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                {/* Notifications Pill */}
                {(() => {
                  const visibleNotifications = notifications.filter(n => !clearedNotifIds.includes(n.id));
                  return (
                <div ref={notifRef} style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => { setShowNotifDropdown(!showNotifDropdown); setHasUnread(false) }}
                    aria-label="Notifications"
                    style={{
                      height: '38px',
                      minWidth: '38px',
                      padding: visibleNotifications.length > 0 ? '0 13px' : '0 9px',
                      borderRadius: '999px',
                      background: 'rgba(255, 255, 255, 0.14)',
                      border: '1px solid rgba(255, 255, 255, 0.22)',
                      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
                      backdropFilter: 'blur(12px)',
                      WebkitBackdropFilter: 'blur(12px)',
                      cursor: 'pointer',
                      position: 'relative',
                      color: '#ffffff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '5px',
                      fontWeight: '800',
                      fontSize: '13.5px'
                    }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" style={{ animation: hasUnread && visibleNotifications.length > 0 ? 'swing 2s ease-in-out infinite' : 'none' }}>
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                      <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
                    </svg>
                    {visibleNotifications.length > 0 && (
                      <span>{visibleNotifications.length}</span>
                    )}
                    {hasUnread && visibleNotifications.length > 0 && (
                      <span style={{ position: 'absolute', top: '6px', right: '6px', width: '7px', height: '7px', backgroundColor: '#ef4444', borderRadius: '50%' }} />
                    )}
                  </button>

                  {showNotifDropdown && (
                    <div
                      style={{
                        position: 'fixed',
                        top: '62px',
                        left: '0',
                        right: '0',
                        display: 'flex',
                        justifyContent: 'center',
                        padding: '0 14px',
                        boxSizing: 'border-box',
                        pointerEvents: 'none',
                        zIndex: 999999
                      }}
                    >
                      <div style={{
                        width: 'min(100%, 416px)',
                        pointerEvents: 'auto',
                        backgroundColor: theme === 'dark' ? 'rgba(15, 23, 42, 0.97)' : 'rgba(255, 255, 255, 0.98)',
                        backdropFilter: 'blur(24px)',
                        WebkitBackdropFilter: 'blur(24px)',
                        borderRadius: '22px',
                        boxShadow: '0 22px 48px rgba(15, 23, 42, 0.34)',
                        padding: '14px 16px',
                        border: theme === 'dark' ? '1px solid rgba(255,255,255,0.14)' : '1px solid rgba(15,23,42,0.08)',
                        animation: 'slideDown 0.24s cubic-bezier(0.16, 1, 0.3, 1)',
                        boxSizing: 'border-box',
                        textAlign: 'left'
                      }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', padding: '0 2px', gap: '8px' }}>
                        <h4 style={{ margin: 0, fontSize: '14px', fontWeight: '900', color: 'var(--ink-strong)', letterSpacing: '-0.2px' }}>
                          Notifications
                        </h4>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {visibleNotifications.length > 0 && (
                            <button
                              type="button"
                              onClick={clearAllNotifications}
                              title="Clear all notifications"
                              style={{
                                background: theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(148, 163, 184, 0.2)',
                                border: 'none',
                                borderRadius: '999px',
                                padding: '4px 10px',
                                fontSize: '11.5px',
                                fontWeight: '800',
                                color: 'var(--ink-strong)',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                              }}
                            >
                              <span>✕</span>
                              <span>Clear</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              markNotifIdsSeen(visibleNotifications.map(n => n.id).filter(Boolean));
                              setHasUnread(false);
                              setShowNotifDropdown(false);
                            }}
                            style={{
                              background: 'none',
                              border: 'none',
                              fontSize: '12px',
                              fontWeight: '700',
                              color: theme === 'dark' ? '#93c5fd' : '#1e3a8a',
                              cursor: 'pointer',
                              padding: 0
                            }}
                          >
                            Done
                          </button>
                        </div>
                      </div>
                      {visibleNotifications.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '340px', overflowY: 'auto' }}>
                          {visibleNotifications.map(n => {
                            const thumbUrl = resolveNotifThumb(n.thumbnail, API_URL);
                            return (
                              <div
                                key={n.id}
                                onClick={() => openIosBannerTarget(n)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={e => { if (e.key === 'Enter') openIosBannerTarget(n) }}
                                style={{
                                  width: '100%',
                                  boxSizing: 'border-box',
                                  textAlign: 'left',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                  padding: '10px 11px',
                                  backgroundColor: 'var(--bg-secondary)',
                                  borderRadius: '16px',
                                  border: '1px solid var(--border)',
                                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
                                  cursor: 'pointer'
                                }}
                              >
                                <div style={{
                                  width: '34px',
                                  height: '34px',
                                  borderRadius: '10px',
                                  background: 'linear-gradient(135deg, #0b1120, #1e3a8a)',
                                  color: '#fff',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '16px',
                                  flexShrink: 0
                                }}>
                                  {n.icon || '🔔'}
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                                    <span style={{ fontSize: '12.5px', fontWeight: '800', color: 'var(--ink-strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                      {n.title || 'Caseily Update'}
                                    </span>
                                    <span style={{ fontSize: '10.5px', fontWeight: '600', color: 'var(--ink-faint)', flexShrink: 0 }}>
                                      {formatIosTimeAgo(n.created_at)}
                                    </span>
                                  </div>
                                  <div style={{ fontSize: '12px', color: 'var(--ink-muted)', fontWeight: '500', marginTop: '2px', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                    {n.text}
                                  </div>
                                </div>
                                {thumbUrl && (
                                  <img src={thumbUrl} alt="" style={{ width: '36px', height: '36px', borderRadius: '8px', objectFit: 'cover', flexShrink: 0 }} />
                                )}
                                <button
                                  type="button"
                                  aria-label="Clear notification"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    dismissSingleNotification(n.id);
                                  }}
                                  style={{
                                    width: '22px',
                                    height: '22px',
                                    borderRadius: '50%',
                                    border: 'none',
                                    background: theme === 'dark' ? 'rgba(255,255,255,0.14)' : 'rgba(148,163,184,0.22)',
                                    color: 'var(--ink-muted)',
                                    fontSize: '11px',
                                    fontWeight: '800',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    flexShrink: 0,
                                    padding: 0
                                  }}
                                >
                                  ✕
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p style={{ margin: 0, fontSize: '13px', color: 'var(--ink-muted)', textAlign: 'center', padding: '14px 0' }}>No notifications yet</p>
                      )}
                      </div>
                    </div>
                  )}
                </div>
                  );
                })()}

                {/* Search Toggle Circle */}
                <button
                  type="button"
                  data-search-toggle="true"
                  onClick={() => setSiteSearchFocused(s => !s)}
                  aria-label="Search Caseily"
                  title="Search"
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    background: siteSearchFocused
                      ? '#1e3a8a'
                      : 'rgba(255, 255, 255, 0.14)',
                    border: '1px solid rgba(255, 255, 255, 0.22)',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
                    backdropFilter: 'blur(12px)',
                    WebkitBackdropFilter: 'blur(12px)',
                    cursor: 'pointer',
                    padding: 0,
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"></circle>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                  </svg>
                </button>
              </div>
            </div>

            {/* Expandable Frosted Glass Search Input + Suggestions Dropdown */}
            {siteSearchFocused && (
              <div ref={siteSearchRef} style={{ position: 'relative', marginBottom: '12px', animation: 'slideDown 0.2s cubic-bezier(0.16, 1, 0.3, 1)' }}>
                <form onSubmit={handleSiteSearchSubmit} style={{ width: '100%' }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    backgroundColor: theme === 'dark' ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.96)',
                    backdropFilter: 'blur(18px) saturate(180%)',
                    WebkitBackdropFilter: 'blur(18px) saturate(180%)',
                    borderRadius: '999px',
                    padding: '0 14px',
                    height: '40px',
                    border: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.24)' : '1px solid rgba(255, 255, 255, 1)',
                    boxShadow: '0 8px 22px rgba(15, 23, 42, 0.12)',
                    gap: '8px'
                  }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={theme === 'dark' ? '#94a3b8' : '#64748b'} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                    <input
                      autoFocus
                      type="text"
                      className="hero-search-input"
                      value={siteSearchQuery}
                      onChange={e => setSiteSearchQuery(e.target.value)}
                      placeholder="Search cases, tracking, reviews, reels..."
                      style={{
                        flex: 1,
                        minWidth: 0,
                        border: 'none',
                        outline: 'none',
                        backgroundColor: 'transparent',
                        color: theme === 'dark' ? '#ffffff' : '#0f172a',
                        fontSize: '13.5px',
                        fontWeight: '600',
                        fontFamily: 'inherit'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => { setSiteSearchQuery(''); setSiteSearchFocused(false); }}
                      aria-label="Close search"
                      style={{
                        background: theme === 'dark' ? 'rgba(255,255,255,0.12)' : '#e2e8f0',
                        border: 'none',
                        width: '22px',
                        height: '22px',
                        borderRadius: '50%',
                        cursor: 'pointer',
                        color: theme === 'dark' ? '#ffffff' : '#334155',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '11px',
                        fontWeight: '700',
                        flexShrink: 0
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </form>

                {/* Search Suggestions Dropdown */}
                <div style={{
                  position: 'absolute',
                  top: '46px',
                  left: 0,
                  right: 0,
                  backgroundColor: 'var(--bg-card)',
                  borderRadius: '18px',
                  boxShadow: '0 16px 40px rgba(0, 0, 0, 0.24)',
                  border: '1px solid var(--border)',
                  padding: '10px',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  zIndex: 99999,
                  animation: 'slideDown 0.2s ease'
                }}>
                  <div style={{ fontSize: '11px', fontWeight: '800', color: 'var(--ink-faint)', textTransform: 'uppercase', letterSpacing: '0.6px', padding: '6px 8px 4px' }}>
                    {siteSearchQuery.trim() ? 'Matching Results' : 'Quick Suggestions'}
                  </div>

                  {(siteSearchQuery.trim()
                    ? siteSearchCatalogue.filter(item =>
                        item.title.toLowerCase().includes(siteSearchQuery.toLowerCase()) ||
                        item.desc.toLowerCase().includes(siteSearchQuery.toLowerCase()) ||
                        item.keywords.some(k => k.includes(siteSearchQuery.toLowerCase()))
                      )
                    : siteSearchCatalogue.slice(0, 5)
                  ).map(item => (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (item.path) {
                          window.history.pushState({}, '', item.path)
                          setCurrentPath(item.path)
                          window.scrollTo(0, 0)
                        } else if (item.action) {
                          item.action()
                        } else if (item.url) {
                          window.open(item.url, '_blank')
                        }
                        setSiteSearchFocused(false)
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '10px 12px',
                        borderRadius: '12px',
                        cursor: 'pointer',
                        transition: 'background 0.15s ease'
                      }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <span style={{ fontSize: '20px', flexShrink: 0 }}>{item.icon}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--ink-strong)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--ink-muted)', marginTop: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.desc}
                        </div>
                      </div>
                      <span style={{ fontSize: '14px', color: 'var(--ink-faint)' }}>→</span>
                    </div>
                  ))}

                  {siteSearchQuery.trim() && (
                    <div
                      onClick={() => {
                        window.open('https://wa.me/c/919167788773', '_blank')
                        setSiteSearchFocused(false)
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '10px 12px',
                        marginTop: '4px',
                        borderRadius: '12px',
                        backgroundColor: 'rgba(37, 211, 102, 0.1)',
                        border: '1px solid rgba(37, 211, 102, 0.3)',
                        cursor: 'pointer',
                        color: '#16a34a',
                        fontSize: '13px',
                        fontWeight: '700'
                      }}
                    >
                      <span>🛍️</span>
                      <span style={{ flex: 1 }}>Search "{siteSearchQuery}" in WhatsApp Catalog</span>
                      <span>→</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Row 2: Spotlight Portrait Story Cards (Image 1 Layout) */}
            <section id="highlights" style={{ padding: '2px 0 6px', margin: 0 }}>
              <div className="highlights-scroll" style={{ gap: '10px', padding: '2px 2px 6px', scrollSnapType: 'x mandatory', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch', touchAction: 'pan-x' }}>
                {(() => {
                  const dynamicHighlights = spotlightStories.map(h => {
                    if (h.id === 'reviews') {
                      const approvedPhotos = approvedReviews.filter(r => r.photo).map(r => r.photo.startsWith('http') ? r.photo : `${API_URL}/uploads/${r.photo}`)
                      return { ...h, stories: [...(h.stories || []), ...approvedPhotos] }
                    }
                    return h
                  })
                  const CARD_GRADIENTS = [
                    'linear-gradient(155deg, #0b1120 0%, #172554 100%)',
                    'linear-gradient(155deg, #172554 0%, #1e3a8a 100%)',
                    'linear-gradient(155deg, #10b981 0%, #047857 100%)',
                    'linear-gradient(155deg, #1e3a8a 0%, #0f172a 100%)',
                    'linear-gradient(155deg, #f59e0b 0%, #d97706 100%)'
                  ]
                  return dynamicHighlights.map((h, idx) => {
                    const resolvedCover = resolveStoryMedia(h.cover)
                    return (
                    <div
                      key={h.id}
                      onClick={() => {
                        if (h.id === 'happy_customers' && (!h.stories || h.stories.length === 0)) {
                          window.history.pushState({}, '', '/reviews');
                          setCurrentPath('/reviews');
                          window.scrollTo(0, 0);
                        } else {
                          setActiveStoryHighlight(h);
                        }
                      }}
                      style={{
                        width: '92px',
                        height: '132px',
                        borderRadius: '18px',
                        overflow: 'hidden',
                        position: 'relative',
                        flexShrink: 0,
                        scrollSnapAlign: 'start',
                        cursor: 'pointer',
                        background: resolvedCover ? '#0f172a' : CARD_GRADIENTS[idx % CARD_GRADIENTS.length],
                        border: theme === 'dark' ? '1px solid rgba(255, 255, 255, 0.16)' : '1.5px solid rgba(255, 255, 255, 0.9)',
                        boxShadow: '0 8px 20px rgba(15, 23, 42, 0.12)',
                        transition: 'transform 0.2s ease'
                      }}
                    >
                      {/* Full-bleed Background Photo or Centered Emoji */}
                      {resolvedCover ? (
                        <img
                          src={resolvedCover}
                          alt={h.label}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', paddingBottom: '10px', boxSizing: 'border-box' }}>
                          <span style={{ fontSize: '36px', filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.2))' }}>{h.emoji || '✨'}</span>
                        </div>
                      )}

                      {/* Top-Left Circular Avatar Ring Badge (Signature Reference Detail) */}
                      <div
                        style={{
                          position: 'absolute',
                          top: '8px',
                          left: '8px',
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          padding: '2px',
                          background: idx % 3 === 0
                            ? 'linear-gradient(135deg, #34d399, #10b981)'
                            : idx % 3 === 1
                              ? 'linear-gradient(135deg, #38bdf8, #3b82f6)'
                              : 'linear-gradient(135deg, #fbbf24, #f472b6)',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.22)'
                        }}
                      >
                        <div style={{
                          width: '100%',
                          height: '100%',
                          borderRadius: '50%',
                          background: '#0f172a',
                          padding: '1.5px',
                          boxSizing: 'border-box',
                          overflow: 'hidden',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {resolvedCover ? (
                            <img src={resolvedCover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                          ) : (
                            <span style={{ fontSize: '15px' }}>{h.emoji || '✨'}</span>
                          )}
                        </div>
                      </div>

                      {/* Bottom Legibility Scrim + Story Label Inside Card */}
                      <div
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: 0,
                          padding: '22px 8px 8px',
                          background: 'linear-gradient(to top, rgba(15, 23, 42, 0.82) 0%, rgba(15, 23, 42, 0.34) 60%, transparent 100%)',
                          pointerEvents: 'none'
                        }}
                      >
                        <div
                          style={{
                            fontSize: '11px',
                            fontWeight: '700',
                            lineHeight: 1.2,
                            color: '#ffffff',
                            textShadow: '0 1px 3px rgba(0,0,0,0.55)',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden'
                          }}
                        >
                          {h.label}
                        </div>
                      </div>
                    </div>
                  )})
                })()}
              </div>
            </section>
          </div>
        </header>

        {/* ─── CURVED CONTENT SHEET BELOW SPOTLIGHT (SEAMLESS BLEND) ─── */}
        <div
          className="apple-glass-sheet"
          style={{
            borderTopLeftRadius: '28px',
            borderTopRightRadius: '28px',
            marginTop: '-22px',
            paddingTop: '14px',
            paddingBottom: '26px',
            position: 'relative',
            zIndex: 20
          }}
        >
        {/* Subtle Apple-Glass Drag Handle Cue */}
        <div
          aria-hidden="true"
          style={{
            width: '36px',
            height: '4px',
            borderRadius: '999px',
            background: theme === 'dark' ? 'rgba(255, 255, 255, 0.22)' : 'rgba(15, 23, 42, 0.14)',
            margin: '0 auto 12px'
          }}
        />
        {/* ─── CREATE POST COMPOSER (Top of Curved Sheet matching reference layout) ─── */}
        <section id="create-post" style={{ width: '100%', maxWidth: '460px', margin: '0 auto 14px', padding: '0 16px', boxSizing: 'border-box' }}>
          <div
            style={{
              padding: createPostExpanded ? '14px' : '0',
              borderRadius: createPostExpanded ? '18px' : '0',
              background: createPostExpanded ? 'var(--bg-card)' : 'transparent',
              border: createPostExpanded ? '1px solid var(--border)' : 'none',
              boxShadow: createPostExpanded ? '0 8px 24px rgba(15, 23, 42, 0.08)' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            {!createPostExpanded ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #0b1120, #1e3a8a)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '800',
                  fontSize: '15px',
                  flexShrink: 0,
                  boxShadow: '0 2px 8px rgba(15, 23, 42, 0.35)'
                }}>
                  {(currentUser?.name || 'C').charAt(0).toUpperCase()}
                </div>
                <div
                  className="apple-glass-card"
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    borderRadius: '999px',
                    padding: '4px 12px 4px 16px',
                    minHeight: '40px',
                    boxSizing: 'border-box'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setCreatePostExpanded(true)}
                    style={{
                      flex: 1,
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      padding: '6px 0',
                      color: 'var(--ink-muted)',
                      fontSize: '14px',
                      fontWeight: '500',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    What's on your mind?
                  </button>
                  <label
                    title="Attach photos"
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'var(--ink-strong)',
                      flexShrink: 0
                    }}
                  >
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="3" ry="3"></rect>
                      <circle cx="8.5" cy="8.5" r="1.5"></circle>
                      <polyline points="21 15 16 10 5 21"></polyline>
                    </svg>
                    <input type="file" accept="image/*" multiple onChange={handleWallPhotoSelect} style={{ display: 'none' }} />
                  </label>
                  <label
                    title="Take photo"
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'var(--ink-strong)',
                      flexShrink: 0
                    }}
                  >
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                      <circle cx="12" cy="13" r="4"></circle>
                    </svg>
                    <input type="file" accept="image/*" capture="environment" onChange={handleWallPhotoSelect} style={{ display: 'none' }} />
                  </label>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateCommunityPost} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1 }}>
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #0b1120, #1e3a8a)',
                      color: '#fff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: '800',
                      fontSize: '14px',
                      flexShrink: 0
                    }}>
                      {(currentUser?.name || createPostAuthor || 'C').charAt(0).toUpperCase()}
                    </div>
                    {currentUser ? (
                      <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--ink-strong)' }}>{currentUser.name}</div>
                    ) : (
                      <input
                        type="text"
                        value={createPostAuthor}
                        onChange={e => setCreatePostAuthor(e.target.value)}
                        placeholder="Your name (optional)"
                        style={{
                          flex: 1,
                          padding: '7px 12px',
                          borderRadius: '10px',
                          border: '1px solid var(--border)',
                          background: 'var(--bg-secondary)',
                          color: 'var(--ink-strong)',
                          fontSize: '13px',
                          outline: 'none',
                          fontFamily: 'inherit'
                        }}
                      />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCreatePostExpanded(false)}
                    aria-label="Close post composer"
                    style={{
                      background: 'var(--bg-secondary)',
                      border: 'none',
                      borderRadius: '50%',
                      width: '28px',
                      height: '28px',
                      cursor: 'pointer',
                      color: 'var(--ink-muted)',
                      fontSize: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    ✕
                  </button>
                </div>

                <textarea
                  autoFocus
                  rows={3}
                  value={createPostContent}
                  onChange={e => setCreatePostContent(e.target.value)}
                  placeholder="What's on your mind? Share your case photos, thoughts, or questions..."
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: '12px 14px',
                    borderRadius: '14px',
                    border: '1px solid var(--border)',
                    background: 'var(--bg-secondary)',
                    color: 'var(--ink-strong)',
                    fontSize: '14px',
                    lineHeight: '1.45',
                    resize: 'vertical',
                    outline: 'none',
                    fontFamily: 'inherit'
                  }}
                />

                {createPostPreviews.length > 0 && (
                  <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
                    {createPostPreviews.map((src, idx) => (
                      <div key={idx} style={{ position: 'relative', width: '74px', height: '74px', borderRadius: '10px', overflow: 'hidden', flexShrink: 0, border: '1px solid var(--border)' }}>
                        <img src={src} alt="Upload preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <button
                          type="button"
                          onClick={() => handleRemoveWallPhoto(idx)}
                          style={{
                            position: 'absolute',
                            top: '3px',
                            right: '3px',
                            width: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            background: 'rgba(0,0,0,0.7)',
                            color: '#fff',
                            border: 'none',
                            fontSize: '11px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                  <label style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 12px',
                    borderRadius: '10px',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)',
                    color: 'var(--ink-strong)',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer'
                  }}>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#1e5fd1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                      <circle cx="8.5" cy="8.5" r="1.5"></circle>
                      <polyline points="21 15 16 10 5 21"></polyline>
                    </svg>
                    <span>{createPostPreviews.length > 0 ? `Add More (${createPostPreviews.length}/6)` : 'Photo'}</span>
                    <input type="file" accept="image/*" multiple onChange={handleWallPhotoSelect} style={{ display: 'none' }} />
                  </label>

                  <button
                    type="submit"
                    disabled={createPostSubmitting || (!createPostContent.trim() && createPostFiles.length === 0)}
                    style={{
                      padding: '9px 22px',
                      borderRadius: '999px',
                      background: '#1e5fd1',
                      color: '#fff',
                      fontWeight: '700',
                      fontSize: '14px',
                      border: 'none',
                      cursor: createPostSubmitting || (!createPostContent.trim() && createPostFiles.length === 0) ? 'not-allowed' : 'pointer',
                      opacity: createPostSubmitting || (!createPostContent.trim() && createPostFiles.length === 0) ? 0.55 : 1,
                      boxShadow: '0 4px 12px rgba(30, 95, 209, 0.25)'
                    }}
                  >
                    {createPostSubmitting ? 'Posting...' : 'Post'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* ─── COMMUNITY WALL FEED (All posts shown in a single continuous scroll) ─── */}
        <section id="community-wall" style={{ width: '100%', maxWidth: '460px', margin: '0 auto 36px', padding: '0 16px', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', padding: '0 2px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{ margin: 0, fontSize: '18.5px', fontWeight: '900', color: 'var(--ink-strong)', letterSpacing: '-0.4px' }}>
                Community Wall
              </h2>
              {insidersPosts.length > 0 && (
                <span style={{
                  fontSize: '11px',
                  fontWeight: '800',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: theme === 'dark' ? 'rgba(30, 58, 138, 0.36)' : 'rgba(23, 37, 84, 0.1)',
                  color: theme === 'dark' ? '#e2e8f0' : '#172554'
                }}>
                  {insidersPosts.length}
                </span>
              )}
            </div>
          </div>

          {insidersPosts.length === 0 ? (
            <div
              className="apple-glass-card"
              style={{
                borderRadius: '20px',
                padding: '24px 16px',
                textAlign: 'center',
                color: 'var(--ink-muted)',
                fontSize: '13.5px'
              }}
            >
              No community posts yet — share what's on your mind above! ✨
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {insidersPosts.map((post, postIdx) => {
                const displayAuthor = post.author === 'Admin' ? 'CASEILYplus+' : (post.author || 'Caseily Member')
                const isLiked = likedWallPosts.has(post.id)
                const commentsList = post.comments || []
                const isCommentsOpen = openCommentsPostId === post.id

                return (
                  <article
                    key={post.id}
                    id={`wall-post-${post.id}`}
                    className="apple-glass-card home-post-card"
                    style={{
                      borderRadius: '20px',
                      padding: '15px',
                      animationDelay: `${Math.min(postIdx * 0.04, 0.28)}s`
                    }}
                  >
                    {/* Post Author Header */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '50%',
                          background: `hsl(${displayAuthor.charCodeAt(0) * 43 % 360}, 65%, 52%)`,
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: '800',
                          fontSize: '15px',
                          flexShrink: 0
                        }}>
                          {displayAuthor.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontSize: '14.5px', fontWeight: '800', color: 'var(--ink-strong)', lineHeight: 1.2 }}>
                            {displayAuthor}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--ink-faint)', marginTop: '2px' }}>
                            {formatWallTime(post.created_at)}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleWallShare(post)}
                        title="Share post"
                        style={{ background: 'none', border: 'none', color: 'var(--ink-faint)', cursor: 'pointer', fontSize: '16px', padding: '4px 6px' }}
                      >
                        •••
                      </button>
                    </div>

                    {/* Post Content */}
                    {post.content && (
                      <p style={{
                        margin: '0 0 12px 0',
                        fontSize: '14px',
                        lineHeight: '1.5',
                        color: 'var(--ink-strong)',
                        whiteSpace: 'pre-line',
                        wordBreak: 'break-word'
                      }}>
                        {post.content}
                      </p>
                    )}

                    {/* Poll if present */}
                    {post.type === 'poll' && post.poll_options && post.poll_options.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                        {post.poll_options.map((opt, idx) => {
                          const totalVotes = post.poll_options.reduce((acc, o) => acc + (o.votes || 0), 0)
                          const percent = totalVotes === 0 ? 0 : Math.round(((opt.votes || 0) / totalVotes) * 100)
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await fetch(`${API_URL || ''}/api/insiders/${post.id}/vote`, {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ option_index: idx })
                                  })
                                  if (res.ok) {
                                    const data = await fetch(`${API_URL}/api/insiders`).then(r => r.json())
                                    if (data.posts) setInsidersPosts(data.posts)
                                  }
                                } catch {}
                              }}
                              style={{
                                position: 'relative',
                                overflow: 'hidden',
                                background: 'var(--bg-secondary)',
                                border: '1px solid var(--border)',
                                borderRadius: '10px',
                                padding: '10px 12px',
                                textAlign: 'left',
                                cursor: 'pointer'
                              }}
                            >
                              <div style={{ position: 'absolute', top: 0, left: 0, bottom: 0, width: `${percent}%`, background: '#1e5fd1', opacity: 0.16 }} />
                              <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: '600', color: 'var(--ink-strong)' }}>
                                <span>{opt.text}</span>
                                <span>{percent}%</span>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    )}

                    {/* Images Grid (Shows full uncropped images) */}
                    {post.images && post.images.length > 0 && (
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: post.images.length === 1 ? '1fr' : post.images.length === 2 ? 'repeat(2, 1fr)' : 'repeat(3, 1fr)',
                        gap: '8px',
                        marginBottom: '12px'
                      }}>
                        {post.images.map((img, idx) => (
                          <div
                            key={idx}
                            style={{
                              borderRadius: '12px',
                              overflow: 'hidden',
                              backgroundColor: 'var(--bg-secondary)',
                              border: '1px solid var(--border)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}
                          >
                            <img
                              src={img.startsWith('http') ? img : `${API_URL}/uploads/${img}`}
                              alt="Community upload"
                              style={{
                                width: '100%',
                                height: post.images.length === 1 ? 'auto' : '160px',
                                maxHeight: post.images.length === 1 ? '72vh' : '160px',
                                objectFit: 'contain',
                                display: 'block'
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Like / Comment / Share Action Bar */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-around',
                      borderTop: '1px solid var(--border)',
                      paddingTop: '10px',
                      marginTop: '4px'
                    }}>
                      <button
                        type="button"
                        onClick={() => handleWallLike(post.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: isLiked ? '#ef4444' : 'var(--ink-muted)',
                          fontSize: '13px',
                          fontWeight: '700',
                          padding: '4px 10px'
                        }}
                      >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill={isLiked ? '#ef4444' : 'none'} stroke={isLiked ? '#ef4444' : 'currentColor'} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                        </svg>
                        <span>Like{(post.likes || 0) > 0 ? ` (${post.likes})` : ''}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setOpenCommentsPostId(isCommentsOpen ? null : post.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: isCommentsOpen ? '#1e5fd1' : 'var(--ink-muted)',
                          fontSize: '13px',
                          fontWeight: '700',
                          padding: '4px 10px'
                        }}
                      >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                        </svg>
                        <span>Comment{commentsList.length > 0 ? ` (${commentsList.length})` : ''}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleWallShare(post)}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: 'var(--ink-muted)',
                          fontSize: '13px',
                          fontWeight: '700',
                          padding: '4px 10px'
                        }}
                      >
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"></path>
                          <polyline points="16 6 12 2 8 6"></polyline>
                          <line x1="12" y1="2" x2="12" y2="15"></line>
                        </svg>
                        <span>Share</span>
                      </button>
                    </div>

                    {/* Preview of up to 2 comments when not expanded */}
                    {!isCommentsOpen && commentsList.length > 0 && (
                      <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {commentsList.slice(0, 2).map((c, idx) => (
                          <div key={c.id || idx} style={{ backgroundColor: 'var(--bg-secondary)', padding: '7px 11px', borderRadius: '11px', fontSize: '12.5px', lineHeight: '1.35' }}>
                            <span style={{ fontWeight: '700', color: 'var(--ink-strong)', marginRight: '6px' }}>
                              {c.author === 'Admin' ? 'CASEILYplus+' : (c.author || 'Guest')}
                            </span>
                            <span style={{ color: 'var(--ink)' }}>{c.text}</span>
                          </div>
                        ))}
                        {commentsList.length > 2 && (
                          <button
                            type="button"
                            onClick={() => setOpenCommentsPostId(post.id)}
                            style={{ background: 'none', border: 'none', padding: '2px 4px', textAlign: 'left', color: '#1e5fd1', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}
                          >
                            View all {commentsList.length} comments →
                          </button>
                        )}
                      </div>
                    )}

                    {/* Inline Expandable Comments */}
                    {isCommentsOpen && (
                      <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid var(--border)' }}>
                        {commentsList.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '10px', maxHeight: '160px', overflowY: 'auto' }}>
                            {commentsList.map((c, idx) => (
                              <div key={c.id || idx} style={{ backgroundColor: 'var(--bg-secondary)', padding: '8px 12px', borderRadius: '12px', fontSize: '13px' }}>
                                <span style={{ fontWeight: '700', color: 'var(--ink-strong)', marginRight: '6px' }}>
                                  {c.author === 'Admin' ? 'CASEILYplus+' : (c.author || 'Guest')}
                                </span>
                                <span style={{ color: 'var(--ink)' }}>{c.text}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div style={{ fontSize: '12.5px', color: 'var(--ink-faint)', marginBottom: '8px' }}>
                            No comments yet. Be the first!
                          </div>
                        )}

                        {!currentUser && (
                          <input
                            type="text"
                            value={wallCommentAuthor}
                            onChange={e => setWallCommentAuthor(e.target.value)}
                            placeholder="Your name (optional)"
                            style={{
                              width: '100%',
                              boxSizing: 'border-box',
                              padding: '7px 12px',
                              borderRadius: '10px',
                              border: '1px solid var(--border)',
                              background: 'var(--bg-secondary)',
                              color: 'var(--ink-strong)',
                              fontSize: '12.5px',
                              marginBottom: '6px',
                              outline: 'none'
                            }}
                          />
                        )}
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <input
                            type="text"
                            value={commentInput[post.id] || ''}
                            onChange={e => setCommentInput(prev => ({ ...prev, [post.id]: e.target.value }))}
                            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleWallComment(post.id); } }}
                            placeholder="Write a comment..."
                            style={{
                              flex: 1,
                              padding: '9px 14px',
                              borderRadius: '999px',
                              border: '1px solid var(--border)',
                              background: 'var(--bg-secondary)',
                              color: 'var(--ink-strong)',
                              fontSize: '13px',
                              outline: 'none',
                              scrollMarginBottom: '110px'
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => handleWallComment(post.id)}
                            style={{
                              padding: '0 16px',
                              borderRadius: '999px',
                              background: '#1e5fd1',
                              color: '#fff',
                              border: 'none',
                              fontSize: '13px',
                              fontWeight: '700',
                              cursor: 'pointer'
                            }}
                          >
                            Send
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}
        </section>

        {/* Story Viewer Modal for Spotlight */}
        {activeStoryHighlight && (
          <StoryViewer
            highlight={activeStoryHighlight}
            onClose={() => setActiveStoryHighlight(null)}
          />
        )}
        </div>
      </div>
      </>
      )}

      {/* ─── MINIMIZED TACTILE DARK-BLUE FLOATING BOTTOM NAVBAR (Always Visible Like Instagram) ─── */}
      {(() => {
        const explorePaths = ['/explore', '/join-rooms', '/insider-games', '/claim-drops', '/stage-detail', '/screening'];
        const hubPaths = ['/hub', '/reviews', '/review-detail', '/shop', '/deal-detail', '/news', '/news-detail', '/track-order', '/bulk-order', '/events', '/creators-club', '/social-welfare', '/loyalty-points', '/exclusive-drops'];
        const activeNavIdx = (currentPath === '/profile' || showAuthModal || shortcutMenuOpen)
          ? 4
          : hubPaths.includes(currentPath)
            ? 3
            : (explorePaths.includes(currentPath) || currentPath.startsWith('/insider-room/') || currentPath.startsWith('/insider-game/') || currentPath.startsWith('/screening/'))
              ? 2
              : currentPath === '/reels'
                ? 1
                : 0;
        const inactiveInk = theme === 'dark' ? '#94a3b8' : '#475569';
        return (
      <nav aria-label="Primary bottom navigation" className="apple-glass-bottom-nav bottom-nav-tactile-shell" style={{
        position: 'fixed',
        bottom: '12px',
        left: '50%',
        transform: 'translateX(-50%)',
        borderRadius: '999px',
        padding: '4px',
        display: 'flex',
        alignItems: 'center',
        zIndex: 99999,
        width: 'min(88vw, 356px)',
        boxSizing: 'border-box',
        border: DIWALI_THEME ? '1.5px solid rgba(245, 179, 1, 0.5)' : undefined
      }}>
        <div
          className="bottom-nav-recessed-well"
          style={{
            width: '100%',
            padding: '3px',
            borderRadius: '999px',
            boxSizing: 'border-box'
          }}
        >
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
            {/* Smooth sliding 3D glossy dark-blue active capsule */}
            <div
              aria-hidden="true"
              className="apple-glass-nav-pill"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: `calc(${activeNavIdx * 20}%)`,
                width: '20%',
                borderRadius: '999px',
                transition: 'left 0.38s cubic-bezier(0.34, 1.56, 0.64, 1), transform 0.25s ease',
                pointerEvents: 'none',
                zIndex: 0
              }}
            />

            {/* 1. Home */}
            <button
              type="button"
              onClick={() => {
                setShowAuthModal(false);
                setShortcutMenuOpen(false);
                navigateToTab('/', { smoothTop: true });
                setActiveSection('track');
              }}
              style={{
                flex: 1,
                position: 'relative',
                zIndex: 1,
                background: 'none',
                border: 'none',
                padding: '4px 2px 3px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                cursor: 'pointer'
              }}
            >
              <div style={{
                height: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeNavIdx === 0 ? '#ffffff' : inactiveInk,
                transform: activeNavIdx === 0 ? 'scale(1.06)' : 'scale(1)',
                transition: 'color 0.24s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
              }}>
                {activeNavIdx === 0 ? (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12.71 2.29a1 1 0 0 0-1.42 0l-9 8.5A1 1 0 0 0 3 12.5h1v7A1.5 1.5 0 0 0 5.5 21H10v-5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5h4.5A1.5 1.5 0 0 0 20 19.5v-7h1a1 1 0 0 0 .71-1.71l-9-8.5z" />
                  </svg>
                ) : (
                  <svg width="16.5" height="16.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 10.5L12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H15v-5.5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5.5H4.5A1.5 1.5 0 0 1 3 20v-9.5z" />
                  </svg>
                )}
              </div>
              <span style={{
                fontSize: '9.5px',
                fontWeight: activeNavIdx === 0 ? '700' : '600',
                color: activeNavIdx === 0 ? '#ffffff' : inactiveInk,
                textShadow: activeNavIdx === 0 ? '0 1px 2px rgba(15, 23, 42, 0.25)' : 'none',
                letterSpacing: '-0.1px',
                transition: 'color 0.24s ease'
              }}>Home</span>
            </button>

            {/* 2. Reels */}
            <button
              type="button"
              onClick={() => navigateToTab('/reels')}
              style={{
                flex: 1,
                position: 'relative',
                zIndex: 1,
                background: 'none',
                border: 'none',
                padding: '4px 2px 3px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                cursor: 'pointer'
              }}
            >
              <div style={{
                height: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeNavIdx === 1 ? '#ffffff' : inactiveInk,
                transform: activeNavIdx === 1 ? 'scale(1.06)' : 'scale(1)',
                transition: 'color 0.24s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
              }}>
                <svg width="16.5" height="16.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 11h16v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8z"></path>
                  <path d="M4 11l-1-4.5a1.5 1.5 0 0 1 1.1-1.8L18.5 2a1.5 1.5 0 0 1 1.8 1.1L21 6.5 4 11z"></path>
                  <line x1="8.5" y1="4.2" x2="10.5" y2="9.3"></line>
                  <line x1="14" y1="3" x2="16" y2="8"></line>
                  <polygon points="10.5 13.8 15 16 10.5 18.2 10.5 13.8" fill="currentColor" stroke="none"></polygon>
                </svg>
              </div>
              <span style={{
                fontSize: '9.5px',
                fontWeight: activeNavIdx === 1 ? '700' : '600',
                color: activeNavIdx === 1 ? '#ffffff' : inactiveInk,
                textShadow: activeNavIdx === 1 ? '0 1px 2px rgba(15, 23, 42, 0.25)' : 'none',
                letterSpacing: '-0.1px',
                transition: 'color 0.24s ease'
              }}>Reels</span>
            </button>

            {/* 3. Explore */}
            <button
              type="button"
              onClick={() => {
                setShowAuthModal(false);
                setShortcutMenuOpen(false);
                navigateToTab('/explore', { smoothTop: true });
              }}
              style={{
                flex: 1,
                position: 'relative',
                zIndex: 1,
                background: 'none',
                border: 'none',
                padding: '4px 2px 3px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                cursor: 'pointer'
              }}
            >
              <div style={{
                height: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeNavIdx === 2 ? '#ffffff' : inactiveInk,
                transform: activeNavIdx === 2 ? 'scale(1.06)' : 'scale(1)',
                transition: 'color 0.24s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
              }}>
                <svg width="16.5" height="16.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9.5"></circle>
                  <polygon points="15.8 8.2 13.8 13.8 8.2 15.8 10.2 10.2 15.8 8.2" fill={activeNavIdx === 2 ? '#ffffff' : 'none'} stroke="currentColor" strokeWidth="1.8"></polygon>
                </svg>
              </div>
              <span style={{
                fontSize: '9.5px',
                fontWeight: activeNavIdx === 2 ? '700' : '600',
                color: activeNavIdx === 2 ? '#ffffff' : inactiveInk,
                textShadow: activeNavIdx === 2 ? '0 1px 2px rgba(15, 23, 42, 0.25)' : 'none',
                letterSpacing: '-0.1px',
                transition: 'color 0.24s ease'
              }}>Explore</span>
            </button>

            {/* 4. Hub */}
            <button
              type="button"
              onClick={() => {
                setShowAuthModal(false);
                setShortcutMenuOpen(false);
                navigateToTab('/hub', { smoothTop: true });
              }}
              style={{
                flex: 1,
                position: 'relative',
                zIndex: 1,
                background: 'none',
                border: 'none',
                padding: '4px 2px 3px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                cursor: 'pointer'
              }}
            >
              <div style={{
                height: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeNavIdx === 3 ? '#ffffff' : inactiveInk,
                transform: activeNavIdx === 3 ? 'scale(1.06)' : 'scale(1)',
                transition: 'color 0.24s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
              }}>
                <svg width="16.5" height="16.5" viewBox="0 0 24 24" fill={activeNavIdx === 3 ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4" y="4" width="6.5" height="6.5" rx="1.6"></rect>
                  <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"></rect>
                  <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"></rect>
                  <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"></rect>
                </svg>
              </div>
              <span style={{
                fontSize: '9.5px',
                fontWeight: activeNavIdx === 3 ? '700' : '600',
                color: activeNavIdx === 3 ? '#ffffff' : inactiveInk,
                textShadow: activeNavIdx === 3 ? '0 1px 2px rgba(15, 23, 42, 0.25)' : 'none',
                letterSpacing: '-0.1px',
                transition: 'color 0.24s ease'
              }}>Hub</span>
            </button>

            {/* 5. Profile */}
            <button
              type="button"
              onClick={() => {
                if (currentUser) {
                  setShowAuthModal(false);
                  setShortcutMenuOpen(false);
                  setActiveProfileSheet(null);
                  navigateToTab('/profile', { smoothTop: true });
                } else {
                  setAuthMode('login');
                  setShowAuthModal(true);
                }
              }}
              style={{
                flex: 1,
                position: 'relative',
                zIndex: 1,
                background: 'none',
                border: 'none',
                padding: '4px 2px 3px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                cursor: 'pointer'
              }}
            >
              <div style={{
                height: '18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeNavIdx === 4 ? '#ffffff' : inactiveInk,
                transform: activeNavIdx === 4 ? 'scale(1.06)' : 'scale(1)',
                transition: 'color 0.24s ease, transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
              }}>
                {currentUser ? (
                  <div
                    aria-label={currentUser.name || 'User profile'}
                    style={{
                      width: '18.5px',
                      height: '18.5px',
                      borderRadius: '50%',
                      background: activeNavIdx === 4
                        ? 'rgba(255, 255, 255, 0.24)'
                        : currentUser.emoji
                          ? 'rgba(34, 197, 94, 0.14)'
                          : 'linear-gradient(135deg, #0b1120 0%, #1e3a8a 100%)',
                      border: activeNavIdx === 4
                        ? '1.5px solid rgba(255, 255, 255, 0.96)'
                        : '1.5px solid #22c55e',
                      color: '#ffffff',
                      fontSize: currentUser.emoji ? '11px' : '9.5px',
                      fontWeight: '800',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      lineHeight: 1,
                      boxShadow: activeNavIdx === 4 ? 'none' : '0 2px 6px rgba(15, 23, 42, 0.24)'
                    }}
                  >
                    {currentUser.emoji || (currentUser.name || currentUser.phone || 'U').trim().charAt(0).toUpperCase()}
                  </div>
                ) : (
                  <svg width="16.5" height="16.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="9.5"></circle>
                    <circle cx="12" cy="9.2" r="3"></circle>
                    <path d="M6.8 19.2c1.2-2.2 3.1-3.2 5.2-3.2s4 1 5.2 3.2"></path>
                  </svg>
                )}
              </div>
              <span style={{
                fontSize: '9.5px',
                fontWeight: activeNavIdx === 4 ? '700' : '600',
                color: activeNavIdx === 4 ? '#ffffff' : inactiveInk,
                textShadow: activeNavIdx === 4 ? '0 1px 2px rgba(15, 23, 42, 0.25)' : 'none',
                letterSpacing: '-0.1px',
                transition: 'color 0.24s ease'
              }}>Profile</span>
            </button>
          </div>
        </div>
      </nav>
        );
      })()}

      {/* ─── MINIMAL FESTIVE FOOTER WISH BANNER ─── */}
      {DIWALI_THEME && (
        <div style={{
          textAlign: 'center',
          padding: '12px 16px',
          background: 'linear-gradient(90deg, #070d1e 0%, #1e3a8a 50%, #070d1e 100%)',
          color: '#FFFBEB',
          fontSize: '13px',
          fontWeight: '700',
          borderTop: '1px solid rgba(245, 179, 1, 0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          flexWrap: 'wrap'
        }}>
          <span>🪔</span>
          <span>Happy Diwali from Caseily! Wishing you joy, prosperity & light · Use code <strong style={{ color: '#FDE047', letterSpacing: '0.05em' }}>DIWALI26</strong> for 26% off</span>
          <span>✨</span>
        </div>
      )}
      {!['/explore', '/hub', '/profile'].includes(currentPath) && (
      <footer className="footer-large">
        <div className="container">
          <div className="footer-compact-top">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <img src="/c-logo.png" alt="Caseily" style={{ height: '24px', width: 'auto', borderRadius: '6px' }} />
              <span style={{ fontWeight: 900, fontSize: '16px', letterSpacing: '-0.3px', color: '#ffffff' }}>caseily</span>
            </div>
            <div className="footer-social-icons">
              <a href="https://youtube.com/@caseilyplus?si=GXIR-3isU2OCFKY8" target="_blank" rel="noopener noreferrer" title="YouTube">
                <svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
              </a>
              <a href="https://whatsapp.com/channel/0029VbApzgg9cDDUfdHPdQ2z" target="_blank" rel="noopener noreferrer" title="WhatsApp Channel">
                <svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
              </a>
              <a href="https://www.snapchat.com/add/caseilyplus" target="_blank" rel="noopener noreferrer" title="Snapchat">
                <svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12.146 1.768c-1.894 0-3.518.558-4.757 1.635-1.235 1.071-1.928 2.585-2.062 4.542-.146 2.128.536 3.512.923 4.298.397.808.574 1.168.328 1.458-.204.24-.766.425-1.428.643-1.077.355-2.392.79-3.045 1.503-.314.342-.505.776-.505 1.155 0 .393.18.847.531 1.25.437.5 1.16.89 2.023 1.09.28.064.385.16.347.315-.054.218-.176.621-.304 1.042-.15.49-.313 1.025-.333 1.348-.009.155.032.285.127.375.116.108.286.136.488.077.301-.088.757-.282 1.264-.496.653-.275 1.411-.595 1.954-.627.171-.01.32.063.504.16.398.21.942.497 1.554.809.84.428 1.83.932 2.394.932s1.554-.504 2.395-.932c.611-.312 1.155-.599 1.553-.809.183-.097.333-.17.503-.16.543.032 1.3.352 1.954.627.507.214.963.408 1.264.496.202.06.372.031.488-.077.095-.09.136-.22.127-.375-.02-.323-.183-.858-.333-1.348-.128-.421-.25-.824-.304-1.042-.038-.155.067-.251.347-.315.863-.2 1.586-.59 2.023-1.09.35-.403.531-.857.531-1.25 0-.379-.19-.813-.505-1.155-.653-.713-1.968-1.148-3.045-1.503-.662-.218-1.224-.403-1.428-.643-.246-.29-.069-.65.328-1.458.387-.786 1.069-2.17.923-4.298-.134-1.957-.827-3.471-2.062-4.542-1.239-1.077-2.863-1.635-4.757-1.635z"/></svg>
              </a>
              <a href="https://wa.me/c/919167788773" target="_blank" rel="noopener noreferrer" title="WhatsApp Catalog">
                <svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>
              </a>
            </div>
          </div>

          <div className="footer-compact-links">
            <a onClick={() => { window.history.pushState({}, '', '/news'); setCurrentPath('/news'); window.scrollTo(0, 0); }}>News</a>
            <a onClick={() => { window.history.pushState({}, '', '/reviews'); setCurrentPath('/reviews'); window.scrollTo(0, 0); }}>Reviews</a>
            <a onClick={() => { window.history.pushState({}, '', '/shop'); setCurrentPath('/shop'); window.scrollTo(0, 0); }}>Shop</a>
            <a onClick={() => window.open('https://wa.me/919987759591', '_blank')}>Contact Us</a>
            <a onClick={() => { window.location.href = '/admin'; }}>Admin</a>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} Caseily · All rights reserved</span>
            <span>Terms · Privacy · Shipping</span>
          </div>
        </div>
      </footer>
      )}

      {/* Resale Estimator Modal */}
      {showResaleModal && (
        <div 
          style={{ 
            position: 'fixed', 
            inset: 0, 
            backgroundColor: 'rgba(0,0,0,0.65)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            zIndex: 1000000, 
            backdropFilter: 'blur(6px)',
            padding: '12px'
          }} 
          onClick={() => setShowResaleModal(false)}
        >
          <div 
            style={{ 
              background: '#ffffff', 
              borderRadius: '16px', 
              width: '100%', 
              maxWidth: '460px', 
              maxHeight: '90vh',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.22)',
              border: '1px solid #e2e8f0'
            }} 
            onClick={e => e.stopPropagation()}
          >
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center', 
              padding: '10px 14px', 
              borderBottom: '1px solid #f1f5f9',
              background: '#ffffff'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '16px' }}>📱</span>
                <span style={{ fontSize: '14px', fontWeight: '800', color: '#0f172a' }}>
                  Resale Estimator
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <a 
                  href="/resale-estimator.html" 
                  target="_blank" 
                  rel="noreferrer" 
                  title="Open full page"
                  style={{ 
                    fontSize: '11px', 
                    fontWeight: '700', 
                    color: '#1e3fd1', 
                    textDecoration: 'none',
                    padding: '3px 7px',
                    borderRadius: '5px',
                    background: '#eff4ff'
                  }}
                >
                  Full Page ↗
                </a>
                <button 
                  onClick={() => setShowResaleModal(false)} 
                  style={{ 
                    background: 'none', 
                    border: 'none', 
                    fontSize: '18px', 
                    cursor: 'pointer', 
                    color: '#64748b',
                    padding: '2px 6px',
                    lineHeight: 1
                  }}
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
              <iframe 
                src="/resale-estimator.html" 
                title="Phone Resale Value Estimator" 
                style={{ 
                  width: '100%', 
                  height: '76vh', 
                  border: 'none', 
                  display: 'block',
                  background: '#ffffff'
                }} 
              />
            </div>
          </div>
        </div>
      )}

      {showAuthModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000000, backdropFilter: 'blur(4px)' }} onClick={() => setShowAuthModal(false)}>
          <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '16px', width: '90%', maxWidth: '400px', border: '1px solid var(--border)', boxShadow: 'var(--shadow-card)' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: 'var(--ink-strong)' }}>
                {currentUser ? 'Profile' : (authMode === 'login' ? 'Log In' : 'Sign Up')}
              </h3>
              <button onClick={() => setShowAuthModal(false)} style={{ background: 'none', border: 'none', fontSize: '20px', cursor: 'pointer', color: 'var(--ink-muted)' }}>✕</button>
            </div>
            {!currentUser && (
              <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: 'var(--ink-muted)', lineHeight: 1.4 }}>
                New accounts require admin approval before sign-in is enabled.
              </p>
            )}
            
            {currentUser ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ background: 'var(--bg-secondary)', padding: '16px', borderRadius: '12px' }}>
                  <div style={{ fontSize: '14px', color: 'var(--ink-muted)' }}>Name</div>
                  <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--ink-strong)' }}>{currentUser.name}</div>
                  <div style={{ fontSize: '14px', color: 'var(--ink-muted)', marginTop: '8px' }}>Phone</div>
                  <div style={{ fontSize: '16px', fontWeight: '700', color: 'var(--ink-strong)' }}>{currentUser.phone}</div>
                </div>
                <button onClick={handleLogout} style={{ width: '100%', padding: '12px', borderRadius: '12px', background: '#fee2e2', color: '#dc2626', fontWeight: '800', border: 'none', cursor: 'pointer' }}>
                  Log Out
                </button>
              </div>
            ) : (
              <form onSubmit={handleAuthSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '70vh', overflowY: 'auto' }}>
                {authNotice && <div style={{ color: '#065f46', fontSize: '13.5px', textAlign: 'center', background: '#d1fae5', padding: '10px 12px', borderRadius: '10px', fontWeight: '600', lineHeight: 1.4 }}>{authNotice}</div>}
                {authError && <div style={{ color: '#ef4444', fontSize: '14px', textAlign: 'center', background: '#fee2e2', padding: '8px', borderRadius: '8px' }}>{authError}</div>}
                
                {authMode === 'signup' && (
                  <>
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--ink-muted)', marginBottom: '6px' }}>Select Profile Emoji</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {PROFILE_EMOJIS.map(em => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => setAuthForm(f => ({ ...f, emoji: em }))}
                            style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '10px',
                              border: (authForm.emoji || '😎') === em ? '2px solid #22c55e' : '1px solid var(--border)',
                              background: (authForm.emoji || '😎') === em ? 'rgba(34, 197, 94, 0.14)' : 'var(--bg-secondary)',
                              fontSize: '17px',
                              cursor: 'pointer'
                            }}
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <input type="text" placeholder="Unique Username (e.g. caseily_fan) *" required value={authForm.username} onChange={e => setAuthForm(f => ({ ...f, username: e.target.value.replace(/\s+/g, '').toLowerCase() }))} style={{ width: '100%', boxSizing: 'border-box', padding: '10px 14px', borderRadius: '12px', border: `1px solid ${usernameStatus.checkedFor && (!usernameStatus.available || !usernameStatus.valid) ? '#ef4444' : 'var(--border)'}`, fontSize: '14px', outline: 'none', background: 'var(--bg-default)', color: 'var(--ink-strong)' }} />
                      <div style={{ fontSize: '11.5px', fontWeight: '700', marginTop: '4px', paddingLeft: '4px', color: usernameStatus.checking ? 'var(--ink-muted)' : (!usernameStatus.checkedFor ? 'var(--ink-muted)' : (usernameStatus.available && usernameStatus.valid ? '#16a34a' : '#ef4444')) }}>
                        {usernameStatus.checking
                          ? 'Checking username availability...'
                          : usernameStatus.checkedFor
                            ? (usernameStatus.available && usernameStatus.valid
                                ? `✓ @${usernameStatus.checkedFor} is unique & available (locks to your account)`
                                : `✕ ${usernameStatus.reason || 'Unavailable username'}`)
                            : '🔒 Unique @username — locked to your account'}
                      </div>
                    </div>
                    <input type="text" placeholder="Full Name *" required value={authForm.name} onChange={e => setAuthForm(f => ({ ...f, name: e.target.value }))} style={{ padding: '10px 14px', borderRadius: '12px', border: '1px solid var(--border)', fontSize: '14px', outline: 'none', background: 'var(--bg-default)', color: 'var(--ink-strong)' }} />
                    <input type="email" placeholder="Email ID *" required value={authForm.email} onChange={e => setAuthForm(f => ({ ...f, email: e.target.value }))} style={{ padding: '10px 14px', borderRadius: '12px', border: '1px solid var(--border)', fontSize: '14px', outline: 'none', background: 'var(--bg-default)', color: 'var(--ink-strong)' }} />
                  </>
                )}
                <input type={authMode === 'signup' ? 'tel' : 'text'} placeholder={authMode === 'signup' ? 'Phone Number *' : 'Phone Number or User ID'} required value={authForm.phone} onChange={e => setAuthForm(f => ({ ...f, phone: e.target.value }))} style={{ padding: '10px 14px', borderRadius: '12px', border: '1px solid var(--border)', fontSize: '14px', outline: 'none', background: 'var(--bg-default)', color: 'var(--ink-strong)' }} />
                {authMode === 'signup' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <input type="text" placeholder="Phone Company *" required value={authForm.phone_brand} onChange={e => setAuthForm(f => ({ ...f, phone_brand: e.target.value }))} style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', fontSize: '13.5px', outline: 'none', background: 'var(--bg-default)', color: 'var(--ink-strong)' }} />
                      <input type="text" placeholder="Phone Model *" required value={authForm.phone_model} onChange={e => setAuthForm(f => ({ ...f, phone_model: e.target.value }))} style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', fontSize: '13.5px', outline: 'none', background: 'var(--bg-default)', color: 'var(--ink-strong)' }} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <input type="text" placeholder="Location / City *" required value={authForm.location} onChange={e => setAuthForm(f => ({ ...f, location: e.target.value }))} style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', fontSize: '13.5px', outline: 'none', background: 'var(--bg-default)', color: 'var(--ink-strong)' }} />
                      <input type="text" placeholder="Instagram ID" value={authForm.instagram_id} onChange={e => setAuthForm(f => ({ ...f, instagram_id: e.target.value }))} style={{ padding: '10px 12px', borderRadius: '12px', border: '1px solid var(--border)', fontSize: '13.5px', outline: 'none', background: 'var(--bg-default)', color: 'var(--ink-strong)' }} />
                    </div>
                  </>
                )}
                <input type="password" placeholder="Password *" required value={authForm.password} onChange={e => setAuthForm(f => ({ ...f, password: e.target.value }))} style={{ padding: '10px 14px', borderRadius: '12px', border: '1px solid var(--border)', fontSize: '14px', outline: 'none', background: 'var(--bg-default)', color: 'var(--ink-strong)' }} />
                
                <button type="submit" disabled={authMode === 'signup' && Boolean(usernameStatus.checkedFor) && (!usernameStatus.available || !usernameStatus.valid)} style={{ width: '100%', padding: '12px', borderRadius: '12px', background: '#172554', color: '#fff', fontWeight: '800', border: 'none', cursor: 'pointer', marginTop: '4px', opacity: authMode === 'signup' && Boolean(usernameStatus.checkedFor) && (!usernameStatus.available || !usernameStatus.valid) ? 0.55 : 1 }}>
                  {authMode === 'login' ? 'Log In' : 'Create Account'}
                </button>
                
                <div style={{ textAlign: 'center', fontSize: '14px', color: 'var(--ink-muted)', marginTop: '6px' }}>
                  {authMode === 'login' ? "Don't have an account? " : "Already have an account? "}
                  <button type="button" onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setAuthError(''); setAuthNotice(''); }} style={{ background: 'none', border: 'none', color: 'var(--accent)', fontWeight: '700', cursor: 'pointer', padding: 0 }}>
                    {authMode === 'login' ? 'Sign Up' : 'Log In'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* iPhone-style Live Mobile Push Notification Banner */}
      <IosNotificationBanner
        notification={activeIosBanner}
        closing={iosBannerClosing}
        theme={theme}
        onDismiss={dismissActiveIosBanner}
        onOpen={openIosBannerTarget}
      />

      {/* ─── SHARED PARTICULAR CHAT / POST DEEP-LINK VIEW ─── */}
      {sharedPostId && (() => {
        const targetPost = insidersPosts.find(p => String(p.id) === String(sharedPostId));
        if (!targetPost && insidersPosts.length === 0) return null;
        const displayAuthor = targetPost ? (targetPost.author === 'Admin' ? 'CASEILYplus+' : (targetPost.author || 'Caseily Member')) : '';
        const commentsList = targetPost?.comments || [];
        const isLiked = targetPost ? likedWallPosts.has(targetPost.id) : false;

        return (
          <div
            onClick={closeSharedPostModal}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(2, 6, 23, 0.72)',
              backdropFilter: 'blur(8px)',
              WebkitBackdropFilter: 'blur(8px)',
              zIndex: 1000001,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px'
            }}
          >
            <div
              onClick={e => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: '440px',
                maxHeight: '86vh',
                overflowY: 'auto',
                background: 'var(--bg-card)',
                borderRadius: '24px',
                padding: '18px',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
                border: '1px solid var(--border)'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: '13.5px', fontWeight: '900', color: 'var(--ink-strong)', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                  Shared Chat
                </span>
                <button
                  type="button"
                  onClick={closeSharedPostModal}
                  style={{
                    width: '30px',
                    height: '30px',
                    borderRadius: '50%',
                    border: 'none',
                    background: 'var(--bg-secondary)',
                    color: 'var(--ink-strong)',
                    fontWeight: '800',
                    cursor: 'pointer'
                  }}
                >
                  ✕
                </button>
              </div>

              {!targetPost ? (
                <div style={{ textAlign: 'center', padding: '24px 12px' }}>
                  <p style={{ margin: '0 0 14px', fontSize: '14px', color: 'var(--ink-muted)' }}>
                    This shared post/chat was deleted or is no longer available.
                  </p>
                  <button
                    type="button"
                    onClick={closeSharedPostModal}
                    style={{ padding: '10px 18px', borderRadius: '999px', background: '#172554', color: '#fff', border: 'none', fontWeight: '700', cursor: 'pointer' }}
                  >
                    Back to Community Wall
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: `hsl(${displayAuthor.charCodeAt(0) * 43 % 360}, 65%, 52%)`,
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '800',
                        fontSize: '15px'
                      }}>
                        {displayAuthor.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--ink-strong)' }}>{displayAuthor}</div>
                        <div style={{ fontSize: '12px', color: 'var(--ink-faint)' }}>{formatWallTime(targetPost.created_at)}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleWallShare(targetPost)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '999px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-secondary)',
                        color: 'var(--ink-strong)',
                        fontSize: '12px',
                        fontWeight: '700',
                        cursor: 'pointer'
                      }}
                    >
                      🔗 Copy Link
                    </button>
                  </div>

                  {targetPost.content && (
                    <p style={{ margin: '0 0 12px', fontSize: '15px', lineHeight: '1.5', color: 'var(--ink-strong)', whiteSpace: 'pre-line', wordBreak: 'break-word' }}>
                      {targetPost.content}
                    </p>
                  )}

                  {targetPost.images && targetPost.images.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: targetPost.images.length === 1 ? '1fr' : 'repeat(2, 1fr)', gap: '8px', marginBottom: '12px' }}>
                      {targetPost.images.map((img, idx) => (
                        <img
                          key={idx}
                          src={img.startsWith('http') ? img : `${API_URL}/uploads/${img}`}
                          alt="Shared post"
                          style={{ width: '100%', maxHeight: '50vh', objectFit: 'contain', borderRadius: '12px', background: 'var(--bg-secondary)' }}
                        />
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '10px 0', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', marginBottom: '12px' }}>
                    <button
                      type="button"
                      onClick={() => handleWallLike(targetPost.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: isLiked ? '#ef4444' : 'var(--ink-muted)', fontWeight: '700', fontSize: '13px', padding: 0 }}
                    >
                      {isLiked ? '❤️' : '🤍'} Like ({targetPost.likes || 0})
                    </button>
                    <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--ink-muted)' }}>
                      💬 {commentsList.length} {commentsList.length === 1 ? 'Reply' : 'Replies'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px', maxHeight: '220px', overflowY: 'auto' }}>
                    {commentsList.length === 0 ? (
                      <div style={{ fontSize: '13px', color: 'var(--ink-faint)', textAlign: 'center', padding: '10px 0' }}>
                        No replies yet — start the conversation below!
                      </div>
                    ) : (
                      commentsList.map((c, idx) => (
                        <div key={c.id || idx} style={{ background: 'var(--bg-secondary)', padding: '9px 12px', borderRadius: '12px', fontSize: '13px' }}>
                          <span style={{ fontWeight: '800', color: 'var(--ink-strong)', marginRight: '6px' }}>
                            {c.author === 'Admin' ? 'CASEILYplus+' : (c.author || 'Guest')}
                          </span>
                          <span style={{ color: 'var(--ink)' }}>{c.text}</span>
                        </div>
                      ))
                    )}
                  </div>

                  {!currentUser && (
                    <input
                      type="text"
                      value={wallCommentAuthor}
                      onChange={e => setWallCommentAuthor(e.target.value)}
                      placeholder="Your name (optional)"
                      style={{
                        width: '100%',
                        boxSizing: 'border-box',
                        padding: '8px 12px',
                        borderRadius: '10px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-secondary)',
                        color: 'var(--ink-strong)',
                        fontSize: '12.5px',
                        marginBottom: '8px',
                        outline: 'none'
                      }}
                    />
                  )}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      value={commentInput[targetPost.id] || ''}
                      onChange={e => setCommentInput(prev => ({ ...prev, [targetPost.id]: e.target.value }))}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleWallComment(targetPost.id); } }}
                      placeholder="Reply to this chat..."
                      style={{
                        flex: 1,
                        padding: '10px 14px',
                        borderRadius: '999px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-secondary)',
                        color: 'var(--ink-strong)',
                        fontSize: '13px',
                        outline: 'none'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleWallComment(targetPost.id)}
                      style={{ padding: '0 16px', borderRadius: '999px', background: '#172554', color: '#fff', border: 'none', fontSize: '13px', fontWeight: '700', cursor: 'pointer' }}
                    >
                      Send
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* Community Wall Toast Notification */}
      {wallToast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: '92px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#0f172a',
            color: '#fff',
            padding: '10px 18px',
            borderRadius: '999px',
            fontSize: '13.5px',
            fontWeight: '700',
            zIndex: 999999,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            whiteSpace: 'nowrap'
          }}
        >
          {wallToast}
        </div>
      )}

      {/* Diwali Toast Notification (when coupon is tapped) */}
      {diwaliToast && (
        <div className="diwali-toast" role="status" aria-live="polite">
          {diwaliToast}
        </div>
      )}

    </div>
  )
}

export default App