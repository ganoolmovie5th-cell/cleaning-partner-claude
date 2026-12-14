import { useState } from 'react'
import { Avatar } from '../Avatar'
import { Icon } from '../Icon'
import { usePrefs } from '../i18n'
import { isStale, daysSince, staleKey, STALE_DAYS } from '../stale'
import type { Chore, Comment, Member, Rpc } from '../types'
import ChoreCard from './ChoreCard'
import ChoreDialogs from './ChoreDialogs'

export default function Chores({ houseId, chores, comments, members, me, isOwner, name, rpc, goConfirm, setErr }: {
  houseId: string; chores: Chore[]; comments: Comment[]; members: Member[]; me: string; isOwner: boolean
  name: (id: string) => string; rpc: Rpc; goConfirm: () => void; setErr: (m: string) => void
}) {
  const { t } = usePrefs()
  const other = members.find((m) => m.user_id !== me)
  const [dialog, setDialog] = useState<{ kind: 'add' | 'skip' | 'delete'; chore?: Chore } | null>(null)

  const visible = chores.filter((c) => isOwner || (c.status !== 'proposed' && c.status !== 'rejected'))
  const now = Date.now()
  const rank = (c: Chore) => (c.turn_user === me && c.status === 'todo' ? 0 : c.status === 'awaiting' && c.turn_user !== me ? 1 : c.status === 'rejected' ? 2 : 3)
  const sorted = [...visible].sort((a, b) => rank(a) - rank(b) || Number(isStale(b, now)) - Number(isStale(a, now)) || daysSince(b, now) - daysSince(a, now))
  const myTurns = visible.filter((c) => c.turn_user === me && c.status === 'todo').length
  const staleCount = visible.filter((c) => isStale(c, now)).length

  const chip = (c: Chore) => {
    const otherName = other?.display_name ?? 'Partner'
    if (c.status === 'proposed') return <span className="chip wait">{t('Menunggu {name} menerima', { name: otherName })}</span>
    if (c.status === 'rejected') return <span className="chip wait">{t('Ditolak {name}', { name: otherName })}</span>
    if (c.status === 'awaiting') return <span className="chip wait">{t('Menunggu konfirmasi')}</span>
    if (c.pending_turn && c.status === 'todo') return <span className="chip wait">{t('Usul ganti giliran')}</span>
    if (c.status === 'skip_requested') return <span className="chip wait">{t('Minta dilewati')}</span>
    const g = members.find((m) => m.user_id === c.turn_user)?.gender
    return c.turn_user === me
      ? <span className="chip turn"><Avatar gender={g} size={20} />{t('Giliran kamu')}</span>
      : <span className="chip idle"><Avatar gender={g} size={20} />{t('Giliran {name}', { name: name(c.turn_user) })}</span>
  }

  return (
    <section className="stack">
      <div className="row between chores-head">
        <p className="muted">{visible.length === 0 ? t('Belum ada tugas.') : myTurns > 0 ? t('{n} tugas menunggu kamu.', { n: myTurns }) : t('Semua tugas kamu sudah beres.')}</p>
        {isOwner && <button type="button" className="btn small" onClick={() => setDialog({ kind: 'add' })}><span aria-hidden="true">+</span> {t('Tambah tugas')}</button>}
      </div>
      {staleCount > 0 && (
        <div className="notice warn" role="status">
          <Icon name="alert" size={18} />
          <span>{t('{n} tugas tertahan {d} hari atau lebih. Yuk diberesin.', { n: staleCount, d: STALE_DAYS })}</span>
        </div>
      )}
      {visible.length === 0 && <p className="card muted">{isOwner ? t('Tekan "Tambah tugas" untuk mulai, misalnya "Cuci piring".') : t('Pemilik rumah yang menambahkan tugas, nanti kamu tinggal menerimanya.')}</p>}
      {sorted.map((c) => (
        <ChoreCard key={c.id} c={c} chip={chip(c)} stale={isStale(c, now) ? t(staleKey[c.status], { n: daysSince(c, now) }) : ''}
          notes={comments.filter((n) => n.chore_id === c.id)} houseId={houseId} members={members} me={me} isOwner={isOwner}
          name={name} rpc={rpc} goConfirm={goConfirm} setErr={setErr}
          onSkip={() => setDialog({ kind: 'skip', chore: c })} onDelete={() => setDialog({ kind: 'delete', chore: c })} />
      ))}
      <ChoreDialogs dialog={dialog} close={() => setDialog(null)} members={members} me={me} isOwner={isOwner} rpc={rpc} />
    </section>
  )
}
