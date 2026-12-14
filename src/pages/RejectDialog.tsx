import { useEffect, useState } from 'react'
import ConfirmDialog from '../ConfirmDialog'
import { usePrefs } from '../i18n'
import type { Chore, Rpc } from '../types'

// Mengembalikan tugas dengan alasan opsional. Alasan disimpan sebagai catatan di tugas itu.
export default function RejectDialog({ chore, close, name, rpc }: { chore: Chore | null; close: () => void; name: (id: string) => string; rpc: Rpc }) {
  const { t } = usePrefs()
  const [note, setNote] = useState('')
  useEffect(() => setNote(''), [chore])
  const send = async () => {
    if (!chore) return
    const body = note.trim()
    if (await rpc('reject_done', { c_id: chore.id }) && body) await rpc('add_comment', { c_id: chore.id, body })
  }
  return (
    <ConfirmDialog open={!!chore} tone="primary" title={t('Kembalikan tugas?')} confirmLabel={t('Kembalikan')} onClose={close} onConfirm={send}>
      <p>{t('{task} kembali ke {name} untuk dikerjakan lagi.', { task: chore?.name ?? '', name: chore ? name(chore.turn_user) : '' })}</p>
      <div className="field">
        <label htmlFor="reject-note">{t('Alasan (opsional)')}</label>
        <input id="reject-note" maxLength={300} placeholder={t('Contoh: piringnya masih berminyak')} value={note} onChange={(e) => setNote(e.target.value)} />
        <span className="caption muted">{t('Alasan disimpan sebagai catatan di tugas ini.')}</span>
      </div>
    </ConfirmDialog>
  )
}
