import { useRef, useState } from 'react'

const THUMB = 48 // thumb 40px + 4px padding each side

export default function Slide({ label, onDone, tone = 'primary' }: { label: string; onDone: () => void; tone?: 'primary' | 'secondary' }) {
  const track = useRef<HTMLDivElement>(null)
  const start = useRef<number | null>(null)
  const [x, setX] = useState(0)
  const max = () => (track.current?.clientWidth ?? 0) - THUMB

  const finish = () => {
    const done = x >= max() * 0.9
    start.current = null
    setX(0)
    if (done) onDone()
  }

  return (
    <div className={`slide ${tone === 'secondary' ? 'secondary' : ''}`} ref={track}>
      <div className="slide-label">{label}</div>
      <button
        type="button"
        aria-label={label}
        className={`slide-thumb ${start.current !== null ? 'dragging' : ''}`}
        style={{ transform: `translateX(${x}px)` }}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = e.clientX - x }}
        onPointerMove={(e) => { if (start.current !== null) setX(Math.min(Math.max(0, e.clientX - start.current), max())) }}
        onPointerUp={finish}
        onPointerCancel={() => { start.current = null; setX(0) }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onDone() } }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
      </button>
    </div>
  )
}
