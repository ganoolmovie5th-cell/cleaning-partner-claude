import { CSSProperties, useRef, useState } from 'react'
import { Icon } from './Icon'
import { usePrefs } from './i18n'

const THUMB = 48 // thumb 40px + 4px padding tiap sisi

export default function Slide({ label, doneLabel, onDone, tone = 'primary' }: { label: string; doneLabel?: string; onDone: () => void; tone?: 'primary' | 'secondary' }) {
  const { t } = usePrefs()
  const track = useRef<HTMLDivElement>(null)
  const start = useRef<number | null>(null)
  const [x, setX] = useState(0)
  const [drag, setDrag] = useState(false)
  const [done, setDone] = useState(false)
  const max = () => Math.max(1, (track.current?.clientWidth ?? 1) - THUMB)

  const complete = () => {
    if (done) return
    setDone(true)
    setX(max())
    navigator.vibrate?.(30)
    setTimeout(() => { onDone(); setDone(false); setX(0) }, 700)
  }
  const release = () => {
    if (start.current === null) return
    start.current = null
    setDrag(false)
    if (x >= max() * 0.88) complete()
    else setX(0)
  }
  const p = done ? 1 : x / max()

  return (
    <div
      ref={track}
      className={`slide ${tone === 'secondary' ? 'secondary' : ''} ${done ? 'done' : ''} ${drag ? 'dragging' : ''}`}
      style={{ '--p': p } as CSSProperties}
    >
      <div className="slide-fill" style={{ width: x + THUMB }} />
      <div className="slide-label" style={{ opacity: done ? 0 : Math.max(0, 1 - p * 1.4) }}>
        <span className="shimmer">{label}</span>
        <span className="hint" aria-hidden="true"><Icon name="chevron" size={16} stroke={3} /><Icon name="chevron" size={16} stroke={3} /><Icon name="chevron" size={16} stroke={3} /></span>
      </div>
      <div className="slide-done" aria-live="polite">{done ? doneLabel ?? t('Terkirim') : ''}</div>
      <button
        type="button"
        aria-label={label}
        className="slide-thumb"
        style={{ transform: `translateX(${x}px) scale(${drag ? 1.08 : 1})` }}
        onPointerDown={(e) => { if (done) return; e.currentTarget.setPointerCapture(e.pointerId); start.current = e.clientX - x; setDrag(true) }}
        onPointerMove={(e) => { if (start.current !== null) setX(Math.min(Math.max(0, e.clientX - start.current), max())) }}
        onPointerUp={release}
        onPointerCancel={() => { start.current = null; setDrag(false); setX(0) }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); complete() } }}
      >
        <Icon name={done ? 'check' : 'arrow'} size={20} stroke={3} />
      </button>
    </div>
  )
}
