import type { ReactNode } from 'react'
import Slide from '../Slide'

// Satu pola untuk semua kartu di tab Konfirmasi: label, judul, penjelasan, geser setuju, tombol tolak.
export default function AskCard({ tag, title, children, slideLabel, doneLabel, onYes, noLabel, onNo }: {
  tag: string; title: string; children: ReactNode; slideLabel: string; doneLabel: string; onYes: () => void; noLabel: string; onNo: () => void
}) {
  return (
    <div className="card">
      <span className="chip wait" style={{ justifySelf: 'start' }}>{tag}</span>
      <h3>{title}</h3>
      {children}
      <Slide tone="secondary" label={slideLabel} doneLabel={doneLabel} onDone={onYes} />
      <button className="btn small ghost" onClick={onNo}>{noLabel}</button>
    </div>
  )
}
