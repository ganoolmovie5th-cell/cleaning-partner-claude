import { ReactNode, useEffect, useId, useRef } from 'react'
import { usePrefs } from './i18n'

// Native <dialog>: fokus terkunci, Esc menutup, latar diredupkan.
export default function ConfirmDialog({ open, title, children, confirmLabel, onConfirm, onClose, tone = 'danger', disabled = false }: {
  open: boolean; title: string; children: ReactNode; confirmLabel: string; onConfirm: () => void; onClose: () => void; tone?: 'danger' | 'primary'; disabled?: boolean
}) {
  const { t } = usePrefs()
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} className="dialog" aria-labelledby={titleId} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="stack">
        <h2 id={titleId}>{title}</h2>
        <div className="stack muted">{children}</div>
        <div className="dialog-actions">
          <button type="button" className="btn ghost" onClick={onClose} autoFocus>{t('Batal')}</button>
          <button type="button" className={`btn ${tone === 'danger' ? 'danger' : ''}`} disabled={disabled} onClick={() => { onConfirm(); onClose() }}>{confirmLabel}</button>
        </div>
      </div>
    </dialog>
  )
}
