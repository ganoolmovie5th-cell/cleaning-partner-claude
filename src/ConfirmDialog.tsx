import { ReactNode, useEffect, useRef } from 'react'

// Native <dialog>: fokus terkunci, Esc menutup, latar diredupkan.
export default function ConfirmDialog({ open, title, children, confirmLabel, onConfirm, onClose }: {
  open: boolean; title: string; children: ReactNode; confirmLabel: string; onConfirm: () => void; onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="dlg-title" onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="stack">
        <h2 id="dlg-title">{title}</h2>
        <div className="muted">{children}</div>
        <div className="dialog-actions">
          <button type="button" className="btn ghost" onClick={onClose} autoFocus>Batal</button>
          <button type="button" className="btn danger" onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button>
        </div>
      </div>
    </dialog>
  )
}
