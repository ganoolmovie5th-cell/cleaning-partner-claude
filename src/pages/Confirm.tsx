import { useState } from 'react'
import { usePrefs } from '../i18n'
import { ProofImage } from '../proof'
import type { Chore, Rpc } from '../types'
import AskCard from './AskCard'
import RejectDialog from './RejectDialog'

export default function Confirm({ chores, me, isOwner, ownerName, name, rpc }: { chores: Chore[]; me: string; isOwner: boolean; ownerName: string; name: (id: string) => string; rpc: Rpc }) {
  const { t, tn } = usePrefs()
  const [rejecting, setRejecting] = useState<Chore | null>(null)
  const proposals = isOwner ? [] : chores.filter((c) => c.status === 'proposed')
  const turnChanges = isOwner ? [] : chores.filter((c) => c.pending_turn && c.status === 'todo')
  const skips = chores.filter((c) => c.status === 'skip_requested' && c.turn_user !== me)
  const done = chores.filter((c) => c.status === 'awaiting' && c.turn_user !== me)
  const b = (s: string) => <strong>{s}</strong>
  return (
    <section className="stack">
      {proposals.length + turnChanges.length + skips.length + done.length === 0 && <p className="card muted">{t('Tidak ada yang perlu kamu konfirmasi sekarang.')}</p>}
      {proposals.map((c) => (
        <AskCard key={c.id} tag={t('Tugas baru')} title={c.name} slideLabel={t('Geser untuk menerima')} doneLabel={t('Diterima')}
          onYes={() => rpc('accept_chore', { c_id: c.id })} noLabel={t('Tolak tugas ini')} onNo={() => rpc('reject_chore', { c_id: c.id })}>
          <p className="muted">{t('{owner} mengajukan tugas ini. Giliran pertama: {name}. Mau diterima?', { owner: ownerName, name: name(c.turn_user) })}</p>
        </AskCard>
      ))}
      {turnChanges.map((c) => (
        <AskCard key={'t' + c.id} tag={t('Usul ganti giliran')} title={c.name} slideLabel={t('Geser untuk setuju ganti giliran')} doneLabel={t('Disetujui')}
          onYes={() => rpc('approve_turn_change', { c_id: c.id })} noLabel={t('Tolak, tetap {name}', { name: name(c.turn_user) })} onNo={() => rpc('reject_turn_change', { c_id: c.id })}>
          <p className="muted">{tn('{owner} mengusulkan giliran pindah dari {from} ke {to}. Setuju?', { owner: ownerName, from: b(name(c.turn_user)), to: b(name(c.pending_turn!)) })}</p>
        </AskCard>
      ))}
      {skips.map((c) => (
        <AskCard key={c.id} tag={t('Minta dilewati')} title={c.name} slideLabel={t('Geser untuk setuju')} doneLabel={t('Disetujui')}
          onYes={() => rpc('approve_skip', { c_id: c.id })} noLabel={t('Tolak, tetap giliran {name}', { name: name(c.turn_user) })} onNo={() => rpc('reject_skip', { c_id: c.id })}>
          <p className="muted">{t('{name} minta kamu yang mengerjakan kali ini. Alasan: “{reason}”. Setelah kamu selesai, giliran kembali ke {name}.', { name: name(c.turn_user), reason: c.skip_reason ?? '' })}</p>
        </AskCard>
      ))}
      {done.map((c) => (
        <AskCard key={c.id} tag={t('Cek pekerjaan')} title={c.name} slideLabel={t('Geser untuk konfirmasi')} doneLabel={t('Terkonfirmasi')}
          onYes={() => rpc('confirm_done', { c_id: c.id })} noLabel={t('Belum selesai, kembalikan')} onNo={() => setRejecting(c)}>
          <p className="muted">{t('{name} bilang tugas ini sudah selesai. Sudah benar?', { name: name(c.turn_user) })}</p>
          {c.proof_path ? <ProofImage path={c.proof_path} alt={t('Foto bukti {task}', { task: c.name })} /> : <p className="caption muted">{t('Tanpa foto bukti.')}</p>}
        </AskCard>
      ))}
      <RejectDialog chore={rejecting} close={() => setRejecting(null)} name={name} rpc={rpc} />
    </section>
  )
}
