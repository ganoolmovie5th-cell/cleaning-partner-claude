import { FormEvent, useState } from 'react'
import { Avatar } from '../Avatar'
import { usePrefs } from '../i18n'
import type { Comment, Member, Rpc } from '../types'

// Catatan singkat per tugas. Dua-duanya bisa menulis, hanya penulis yang bisa menghapus.
export default function ChoreNotes({ choreId, notes, members, me, name, rpc }: {
  choreId: string; notes: Comment[]; members: Member[]; me: string; name: (id: string) => string; rpc: Rpc
}) {
  const { t, locale } = usePrefs()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (!draft.trim()) return
    setBusy(true)
    if (await rpc('add_comment', { c_id: choreId, body: draft })) setDraft('')
    setBusy(false)
  }
  const when = (iso: string) => new Date(iso).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  return (
    <div className="notes">
      <p className="caption muted">{t('Catatan')}{notes.length > 0 ? ` (${notes.length})` : ''}</p>
      {notes.map((n) => (
        <div className="note" key={n.id}>
          <Avatar gender={members.find((m) => m.user_id === n.author)?.gender} size={26} />
          <div className="grow">
            <p className="caption muted">{name(n.author)} · {when(n.created_at)}</p>
            <p className="note-body">{n.body}</p>
          </div>
          {n.author === me && <button type="button" className="linkbtn small-link" aria-label={t('Hapus catatan')} onClick={() => rpc('delete_comment', { cm_id: n.id })}>{t('Hapus')}</button>}
        </div>
      ))}
      <form className="note-form" onSubmit={send}>
        <input aria-label={t('Tulis catatan')} placeholder={t('Tulis catatan, misalnya "sabunnya habis"')} maxLength={300} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className="btn small" disabled={busy || !draft.trim()}>{t('Kirim')}</button>
      </form>
    </div>
  )
}
