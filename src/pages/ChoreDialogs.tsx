import { useEffect, useState } from 'react'
import ConfirmDialog from '../ConfirmDialog'
import { usePrefs } from '../i18n'
import type { Chore, Member, Rpc } from '../types'

export function WhoSelect({ id, value, onChange, members, me, disabled = false }: { id: string; value: string; onChange: (v: string) => void; members: Member[]; me: string; disabled?: boolean }) {
  const { t } = usePrefs()
  return (
    <div className="select">
      <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.user_id === me ? t('{name} (kamu)', { name: m.display_name }) : m.display_name}</option>)}
      </select>
    </div>
  )
}

type D = { kind: 'add' | 'skip' | 'delete'; chore?: Chore } | null

export default function ChoreDialogs({ dialog, close, members, me, isOwner, rpc }: { dialog: D; close: () => void; members: Member[]; me: string; isOwner: boolean; rpc: Rpc }) {
  const { t, tn } = usePrefs()
  const otherName = members.find((m) => m.user_id !== me)?.display_name ?? 'Partner'
  const hasOther = members.length > 1
  const [text, setText] = useState('')
  const [who, setWho] = useState(me)
  useEffect(() => { setText(''); setWho(me) }, [dialog, me])
  const c = dialog?.chore
  return (
    <>
      {isOwner && <ConfirmDialog open={dialog?.kind === 'add'} tone="primary" title={t('Tambah tugas')} confirmLabel={t('Simpan')} disabled={!text.trim()}
        onClose={close} onConfirm={() => rpc('add_chore', { c_name: text.trim(), assignee: who })}>
        <div className="field"><label htmlFor="nn">{t('Nama tugas')}</label><input id="nn" required maxLength={60} placeholder={t('Contoh: Cuci piring')} value={text} onChange={(e) => setText(e.target.value)} /></div>
        <div className="field"><label htmlFor="nw">{t('Siapa yang mulai?')}</label><WhoSelect id="nw" value={who} onChange={setWho} members={members} me={me} /></div>
        {hasOther && <p className="caption">{t('{name} akan diminta menerima tugas ini dulu. Kalau ditolak, tugas tidak jalan.', { name: otherName })}</p>}
      </ConfirmDialog>}
      <ConfirmDialog open={dialog?.kind === 'skip'} tone="primary" title={t('Lewati giliran?')} confirmLabel={t('Kirim permintaan')} disabled={!text.trim()}
        onClose={close} onConfirm={() => c && rpc('request_skip', { c_id: c.id, reason: text })}>
        <p>{tn('{name} akan diminta mengerjakan {task} kali ini. Setelah dia selesai, giliran kembali ke kamu.', { name: otherName, task: <strong>{c?.name}</strong> })}</p>
        <div className="field">
          <label htmlFor="skip-reason">{t('Alasan')}</label>
          <input id="skip-reason" maxLength={120} placeholder={t('Contoh: lagi sakit, keluar kota')} value={text} onChange={(e) => setText(e.target.value)} />
        </div>
      </ConfirmDialog>
      <ConfirmDialog open={dialog?.kind === 'delete'} title={t('Hapus tugas?')} confirmLabel={t('Ya, hapus')} onClose={close} onConfirm={() => c && rpc('delete_chore', { c_id: c.id })}>
        <p>{tn('Tugas {task} akan hilang dari daftar kalian berdua. Riwayat yang sudah tercatat tetap ada.', { task: <strong>{c?.name}</strong> })}</p>
      </ConfirmDialog>
    </>
  )
}
