import { useState } from 'react'
import { usePrefs } from '../i18n'
import type { Chore, Member, Rpc } from '../types'
import { WhoSelect } from './ChoreDialogs'

export default function ChoreEdit({ c, members, me, rpc, done }: { c: Chore; members: Member[]; me: string; rpc: Rpc; done: () => void }) {
  const { t } = usePrefs()
  const [name, setName] = useState(c.name)
  const [who, setWho] = useState(c.turn_user)
  const otherName = members.find((m) => m.user_id !== me)?.display_name ?? 'Partner'
  const hasOther = members.length > 1
  const canChange = !hasOther || ['todo', 'proposed', 'rejected'].includes(c.status)
  const save = async () => { if (await rpc('edit_chore', { c_id: c.id, c_name: name.trim(), assignee: who })) done() }
  return (
    <div className="stack">
      <div className="field"><label htmlFor={`en-${c.id}`}>{t('Nama tugas')}</label><input id={`en-${c.id}`} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></div>
      <div className="field">
        <label htmlFor={`ew-${c.id}`}>{t('Giliran sekarang')}</label>
        <WhoSelect id={`ew-${c.id}`} value={who} onChange={setWho} members={members} me={me} disabled={!canChange} />
        {!canChange && <span className="caption muted">{t('Giliran bisa diubah lagi setelah tugas ini dikonfirmasi.')}</span>}
        {canChange && hasOther && c.status === 'todo' && who !== c.turn_user && <span className="caption muted">{t('Perubahan giliran dikirim ke {name} dan baru berlaku setelah dia setuju.', { name: otherName })}</span>}
      </div>
      {c.status === 'rejected' && <p className="caption muted">{t('Setelah disimpan, tugas diajukan lagi ke {name}.', { name: otherName })}</p>}
      <div className="row"><button className="btn small" onClick={save}>{t('Simpan')}</button><button className="btn small ghost" onClick={done}>{t('Batal')}</button></div>
    </div>
  )
}
