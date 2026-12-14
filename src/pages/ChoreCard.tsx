import { ReactNode, useState } from 'react'
import { Icon } from '../Icon'
import { usePrefs } from '../i18n'
import type { Chore, Comment, Member, Rpc } from '../types'
import ChoreEdit from './ChoreEdit'
import ChoreNotes from './ChoreNotes'
import MyTurn from './MyTurn'

export default function ChoreCard({ c, chip, stale, notes, houseId, members, me, isOwner, name, rpc, goConfirm, setErr, onSkip, onDelete }: {
  c: Chore; chip: ReactNode; stale: string; notes: Comment[]; houseId: string; members: Member[]; me: string; isOwner: boolean
  name: (id: string) => string; rpc: Rpc; goConfirm: () => void; setErr: (m: string) => void; onSkip: () => void; onDelete: () => void
}) {
  const { t, tn } = usePrefs()
  const [editing, setEditing] = useState(false)
  const mine = c.turn_user === me
  const otherName = members.find((m) => m.user_id !== me)?.display_name ?? 'Partner'
  const toConfirm = <button className="btn small secondary" onClick={goConfirm}>{t('Buka halaman konfirmasi')}</button>
  return (
    <details className={`card chore ${mine && c.status === 'todo' ? 'mine' : ''} ${stale ? 'stale' : ''}`}>
      <summary className="chore-sum">
        <h3 className="grow">{c.name}</h3>
        {notes.length > 0 && <span className="note-count" aria-label={t('{n} catatan', { n: notes.length })}><Icon name="note" size={15} />{notes.length}</span>}
        {chip}
        <span className="chev" aria-hidden="true"><Icon name="chevron" size={18} stroke={2.5} /></span>
        {stale && <span className="stale-text"><Icon name="alert" size={14} stroke={2.5} />{stale}</span>}
      </summary>
      <div className="chore-body stack">
        {editing ? <ChoreEdit c={c} members={members} me={me} rpc={rpc} done={() => setEditing(false)} /> : (
          <>
            {c.pending_turn && (
              <div className="notice pending">
                <span>{tn('Usulan: giliran pindah ke {name}.', { name: <strong>{name(c.pending_turn)}</strong> })} {isOwner ? t('Menunggu {name} setuju.', { name: otherName }) : t('Buka Konfirmasi untuk menjawab.')}</span>
                {isOwner ? <button type="button" className="linkbtn" onClick={() => rpc('cancel_turn_change', { c_id: c.id })}>{t('Batalkan')}</button>
                  : <button type="button" className="linkbtn strong" onClick={goConfirm}>{t('Buka Konfirmasi')}</button>}
              </div>
            )}
            {c.status === 'todo' && mine && <MyTurn c={c} houseId={houseId} hasOther={members.length > 1} rpc={rpc} setErr={setErr} onSkip={onSkip} />}
            {c.status === 'skip_requested' && mine && (
              <div className="row between wrap">
                <p className="muted">{t('Menunggu {name} menyetujui. Alasan: “{reason}”', { name: otherName, reason: c.skip_reason ?? '' })}</p>
                <button type="button" className="linkbtn" onClick={() => rpc('cancel_skip', { c_id: c.id })}>{t('Batalkan')}</button>
              </div>
            )}
            {c.status === 'skip_requested' && !mine && toConfirm}
            {c.status === 'todo' && !mine && <p className="muted">{t('Menunggu {name} mengerjakan.', { name: name(c.turn_user) })}</p>}
            {c.status === 'awaiting' && mine && <p className="muted">{t('Menunggu {name} mengonfirmasi.', { name: otherName })}</p>}
            {c.status === 'awaiting' && !mine && toConfirm}
            {c.status === 'proposed' && <p className="muted">{t('{name} belum menerima tugas ini.', { name: otherName })}</p>}
            {c.status === 'rejected' && <p className="muted">{t('Ubah tugasnya lalu ajukan lagi, atau hapus.')}</p>}
            <ChoreNotes choreId={c.id} notes={notes} members={members} me={me} name={name} rpc={rpc} />
            {isOwner && (
              <div className="row links">
                <button className="linkbtn" onClick={() => setEditing(true)}>{t('Ubah')}</button>
                <button className="linkbtn danger" onClick={onDelete}>{t('Hapus')}</button>
              </div>
            )}
          </>
        )}
      </div>
    </details>
  )
}
