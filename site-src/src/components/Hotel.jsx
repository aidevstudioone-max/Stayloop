import { useEffect, useState } from 'react'

/**
 * The hotel at dusk. Windows switch on as "bookings" land: first a sweep
 * from the ground floor up, then a slow shimmer where a room or two goes
 * dark and another lights, so the building always looks lived in.
 */
const COLS = 6
const FLOORS = 5
const N = COLS * FLOORS

export function useLitWindows(enabled = true) {
  const [lit, setLit] = useState(() => new Set())
  useEffect(() => {
    if (!enabled) { setLit(new Set(Array.from({ length: N }, (_, i) => i).filter((i) => i % 3))); return }
    const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => {
      const fa = Math.floor(a / COLS), fb = Math.floor(b / COLS)
      return fb - fa || ((a * 7) % COLS) - ((b * 7) % COLS)
    })
    let k = 0
    const timers = []
    const sweep = setInterval(() => {
      if (k >= Math.round(N * 0.8)) { clearInterval(sweep); return }
      const idx = order[k++]
      setLit((s) => new Set(s).add(idx))
    }, 110)
    timers.push(sweep)
    const shimmer = setInterval(() => {
      setLit((s) => {
        const n = new Set(s)
        const on = [...n]
        if (on.length > N * 0.6) n.delete(on[Math.floor(Math.random() * on.length)])
        const off = Array.from({ length: N }, (_, i) => i).filter((i) => !n.has(i))
        if (off.length) n.add(off[Math.floor(Math.random() * off.length)])
        return n
      })
    }, 1300)
    timers.push(shimmer)
    return () => timers.forEach(clearInterval)
  }, [enabled])
  return lit
}

export default function Hotel({ lit, className = '' }) {
  const x0 = 96, y0 = 150, w = 46, h = 58, gx = 22, gy = 26
  return (
    <svg className={`hotel ${className}`} viewBox="0 0 600 600" role="img" aria-label="Illustrated hotel at dusk with windows lighting up">
      <defs>
        <filter id="glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <linearGradient id="facade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#262250" />
          <stop offset="0.55" stopColor="#2e2a5c" />
          <stop offset="1" stopColor="#1d1a3f" />
        </linearGradient>
        <linearGradient id="spill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffbf5e" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffbf5e" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* side wing */}
      <rect x="20" y="300" width="70" height="300" fill="#1b1838" />
      <rect x="510" y="260" width="80" height="340" fill="#1b1838" />
      {[0, 1, 2, 3].map((r) => <rect key={r} x="36" y={322 + r * 62} width="38" height="40" rx="3" fill={(r + 1) % 2 ? '#ffbf5e55' : '#2a2650'} />)}
      {[0, 1, 2, 3, 4].map((r) => <rect key={r} x="530" y={282 + r * 60} width="40" height="38" rx="3" fill={r % 2 ? '#ffbf5e44' : '#2a2650'} />)}

      {/* main block */}
      <rect x="78" y="118" width="444" height="482" fill="url(#facade)" />
      <rect x="70" y="106" width="460" height="18" rx="3" fill="#3a3570" />
      <rect x="62" y="96" width="476" height="12" rx="3" fill="#47417f" />

      {/* rooftop sign */}
      <g transform="translate(300 62)">
        <rect x="-110" y="-24" width="220" height="44" rx="10" fill="#141233" stroke="#3a3570" />
        <text x="0" y="8" textAnchor="middle" fontFamily="Instrument Serif, Georgia, serif" fontSize="30" fill="#ffbf5e" filter="url(#glow)" style={{ letterSpacing: 2 }}>Stayloop</text>
        <rect x="-80" y="20" width="4" height="22" fill="#3a3570" />
        <rect x="76" y="20" width="4" height="22" fill="#3a3570" />
      </g>

      {/* windows */}
      {Array.from({ length: N }, (_, i) => {
        const c = i % COLS, f = Math.floor(i / COLS)
        const x = x0 + c * (w + gx) - (c >= 3 ? -4 : 0)
        const y = y0 + f * (h + gy)
        const on = lit.has(i)
        return (
          <g key={i}>
            <rect className={`win ${on ? 'lit' : ''}`} x={x} y={y} width={w} height={h} rx="4" />
            <rect className="win-frame" x={x} y={y} width={w} height={h} rx="4" />
            <line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} stroke="#3a3566" strokeWidth="1.2" />
            {on && <rect x={x + 4} y={y + 4} width={w / 2 - 6} height={h * 0.38} rx="2" fill="#fff4dc" opacity="0.35" />}
            <rect x={x - 4} y={y + h} width={w + 8} height="5" rx="2" fill="#3a3570" />
          </g>
        )
      })}

      {/* lobby */}
      <rect x="78" y="560" width="444" height="40" fill="#151332" />
      <path d="M200 540 h200 l16 22 h-232z" fill="#c8643a" />
      <path d="M200 540 h200 l16 22 h-232z" fill="url(#spill)" opacity="0.25" />
      <rect x="262" y="562" width="76" height="38" fill="#ffbf5e" filter="url(#glow)" />
      <rect x="298" y="562" width="4" height="38" fill="#b98636" />
      <path d="M240 600 L360 600 L420 640 L180 640 Z" fill="url(#spill)" />
      {/* plants */}
      <circle cx="226" cy="584" r="14" fill="#2f5446" /><rect x="220" y="586" width="12" height="14" fill="#5a4630" />
      <circle cx="374" cy="584" r="14" fill="#2f5446" /><rect x="368" y="586" width="12" height="14" fill="#5a4630" />
    </svg>
  )
}

/** A small skyline for the closing band. */
export function Skyline({ lit }) {
  const blocks = [
    [0, 120, 90], [96, 70, 130], [172, 150, 110], [330, 120, 160], [456, 90, 100], [552, 160, 140], [718, 100, 90], [824, 140, 150], [970, 120, 110], [1096, 104, 130],
  ]
  let n = 0
  return (
    <svg className="skyline" viewBox="0 0 1200 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {blocks.map(([x, bw, bh], b) => (
        <g key={b}>
          <rect x={x} y={190 - bh} width={bw} height={bh} fill={b % 2 ? '#141233' : '#1a1739'} />
          {Array.from({ length: Math.floor((bh - 24) / 26) }, (_, r) =>
            Array.from({ length: Math.floor((bw - 12) / 22) }, (_, c) => {
              const i = n++
              return <rect key={`${r}-${c}`} x={x + 10 + c * 22} y={190 - bh + 14 + r * 26} width="10" height="13" rx="1.5" fill={lit.has(i % 30) ? '#ffbf5e' : '#2a2650'} opacity={lit.has(i % 30) ? 0.9 : 1} />
            }),
          )}
        </g>
      ))}
    </svg>
  )
}
