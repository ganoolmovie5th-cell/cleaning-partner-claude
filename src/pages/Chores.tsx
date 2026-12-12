import { useState } from 'react'
import Slide from '../Slide'
import { Avatar } from '../Avatar'
import ConfirmDialog from '../ConfirmDialog'
import type { Chore, Member, Rpc } from '../types'
import { uploadProof } from '../proof'
import { Icon } from '../Icon'

function WhoSelect({ id, value, onChange, members, me, disabled = false }: { id: string; value: string; onChange: (v: string) => void; members: Member[]; me: string; disabled?: boolean }) {
  return (
    <div className="select">
      <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.user_id === me ? `${m.display_name} (kamu)` : m.display_name}</option>)}
      </select>
    </div>
  )
}

export default function Chores({ houseId, chores, members, me, isOwner, name, rpc, goConfirm, setErr }: {
  houseId: string; chores: Chore[]; members: Member[]; me: string; isOwner: boolean; name: (id: string) => string
  rpc: Rpc; goConfirm: () => void; setErr: (m: string) => void
}) {
  const other = members.find((m) => m.user_id !== me)
  const otherName = other?.display_name ?? 'Partner'
  const [newName, setNewName] = useState('')
  const [assignee, setAssignee] = useState(me)
  const [editing, setEditing] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editWho, setEditWho] = useState(me)
  const [adding, setAdding] = useState(false)

  const visible = chores.filter((c) => isOwner || (c.status !== 'proposed' && c.status !== 'rejected'))
  const rank = (c: Chore) => (c.turn_user === me && c.status === 'todo' ? 0 : c.status === 'awaiting' && c.turn_user !== me ? 1 : c.status === 'rejected' ? 2 : 3)
  const sorted = [...visible].sort((a, b) => rank(a) - rank(b))
  const myTurns = visible.filter((c) => c.turn_user === me && c.status === 'todo').length

  const save = async (id: string) => { if (await rpc('edit_chore', { c_id: id, c_name: editName.trim(), assignee: editWho })) setEditing(null) }
  const [toDelete, setToDelete] = useState<Chore | null>(null)
  const [toSkip, setToSkip] = useState<Chore | null>(null)
  const [reason, setReason] = useState('')
  const [photos, setPhotos] = useState<Record<string, { file: File; url: string }>>({})

  const pick = (id: string, file?: File) => {
    setPhotos((p) => {
      if (p[id]) URL.revokeObjectURL(p[id].url)
      const n = { ...p }
      if (file) n[id] = { file, url: URL.createObjectURL(file) }
      else delete n[id]
      return n
    })
  }
  const finish = async (c: Chore) => {
    let proof: string | null = null
    const ph = photos[c.id]
    if (ph) {
      try { proof = await uploadProof(houseId, c.id, ph.file) } catch (e) { setErr((e as Error).message); return }
    }
    if (await rpc('mark_done', { c_id: c.id, proof })) pick(c.id)
  }

  const chip = (c: Chore) => {
    if (c.status === 'proposed') return <span className="chip wait">Menunggu {otherName} menerima</span>
    if (c.status === 'rejected') return <span className="chip wait">Ditolak {otherName}</span>
    if (c.status === 'awaiting') return <span className="chip wait">Menunggu konfirmasi</span>
    if (c.pending_turn && c.status === 'todo') return <span className="chip wait">Usul ganti giliran</span>
    if (c.status === 'skip_requested') return <span className="chip wait">Minta dilewati</span>
    const g = members.find((m) => m.user_id === c.turn_user)?.gender
    return c.turn_user === me
      ? <span className="chip turn"><Avatar gender={g} size={20} />Giliran kamu</span>
      : <span className="chip idle"><Avatar gender={g} size={20} />Giliran {name(c.turn_user)}</span>
  }

  const canChangeTurn = (c: Chore) => !other || ['todo', 'proposed', 'rejected'].includes(c.status)
  return (
    <section className="stack">
      <div className="row between chores-head">
        <p className="muted">{visible.length === 0 ? 'Belum ada tugas.' : myTurns > 0 ? `${myTurns} tugas menunggu kamu.` : 'Semua tugas kamu sudah beres.'}</p>
        {isOwner && <button type="button" className="btn small" onClick={() => { setAdding(true); setNewName(''); setAssignee(me) }}><span aria-hidden="true">+</span> Tambah tugas</button>}
      </div>
      {visible.length === 0 && <p className="card muted">{isOwner ? 'Tekan "Tambah tugas" untuk mulai, misalnya "Cuci piring".' : 'Pemilik rumah yang menambahkan tugas, nanti kamu tinggal menerimanya.'}</p>}
      {sorted.map((c) => {
        const mine = c.turn_user === me
        return (
          <details className={`card chore ${mine && c.status === 'todo' ? 'mine' : ''}`} key={c.id}>
            <summary className="chore-sum">
              <h3 className="grow">{c.name}</h3>
              {chip(c)}
              <span className="chev" aria-hidden="true"><Icon name="chevron" size={18} stroke={2.5} /></span>
            </summary>
            <div className="chore-body stack">
            {editing === c.id ? (
              <div className="stack">
                <div className="field"><label htmlFor={`en-${c.id}`}>Nama tugas</label><input id={`en-${c.id}`} value={editName} maxLength={60} onChange={(e) => setEditName(e.target.value)} /></div>
                <div className="field">
                  <label htmlFor={`ew-${c.id}`}>Giliran sekarang</label>
                  <WhoSelect id={`ew-${c.id}`} value={editWho} onChange={setEditWho} members={members} me={me} disabled={!canChangeTurn(c)} />
                  {!canChangeTurn(c) && <span className="caption muted">Giliran bisa diubah lagi setelah tugas ini dikonfirmasi.</span>}
                  {canChangeTurn(c) && other && c.status === 'todo' && editWho !== c.turn_user && <span className="caption muted">Perubahan giliran dikirim ke {otherName} dan baru berlaku setelah dia setuju.</span>}
                </div>
                {c.status === 'rejected' && <p className="caption muted">Setelah disimpan, tugas diajukan lagi ke {otherName}.</p>}
                <div className="row"><button className="btn small" onClick={() => save(c.id)}>Simpan</button><button className="btn small ghost" onClick={() => setEditing(null)}>Batal</button></div>
              </div>
            ) : (
              <>
                {c.pending_turn && (
                  <div className="notice pending">
                    <span>Usulan: giliran pindah ke <strong>{name(c.pending_turn)}</strong>. {isOwner ? `Menunggu ${otherName} setuju.` : 'Buka Konfirmasi untuk menjawab.'}</span>
                    {isOwner ? <button type="button" className="linkbtn" onClick={() => rpc('cancel_turn_change', { c_id: c.id })}>Batalkan</button>
                      : <button type="button" className="linkbtn strong" onClick={goConfirm}>Buka Konfirmasi</button>}
                  </div>
                )}
                {c.status === 'todo' && mine && (
                  <>
                    <div className="row photo-row">
                      {photos[c.id] ? (
                        <>
                          <img className="thumb" src={photos[c.id].url} alt={`Foto bukti ${c.name}`} />
                          <span className="caption muted grow">Foto bukti siap dikirim.</span>
                          <button type="button" className="linkbtn" onClick={() => pick(c.id)}>Hapus foto</button>
                        </>
                      ) : (
                        <label className="btn small ghost file">
                          <Icon name="camera" size={18} />Tambah foto bukti
                          <input type="file" accept="image/*" capture="environment" onChange={(e) => pick(c.id, e.target.files?.[0])} />
                        </label>
                      )}
                      <span className="caption muted">Opsional</span>
                    </div>
                    <Slide label="Geser kalau sudah selesai" doneLabel="Selesai" onDone={() => finish(c)} />
                    {other && <button type="button" className="linkbtn" style={{ justifySelf: 'start' }} onClick={() => { setToSkip(c); setReason('') }}>Nggak bisa sekarang? Minta lewati giliran</button>}
                  </>
                )}
                {c.status === 'skip_requested' && mine && (
                  <div className="row between wrap">
                    <p className="muted">Menunggu {otherName} menyetujui. Alasan: “{c.skip_reason}”</p>
                    <button type="button" className="linkbtn" onClick={() => rpc('cancel_skip', { c_id: c.id })}>Batalkan</button>
                  </div>
                )}
                {c.status === 'skip_requested' && !mine && <button className="btn small secondary" onClick={goConfirm}>Buka halaman konfirmasi</button>}
                {c.status === 'todo' && !mine && <p className="muted">Menunggu {name(c.turn_user)} mengerjakan.</p>}
                {c.status === 'awaiting' && mine && <p className="muted">Menunggu {otherName} mengonfirmasi.</p>}
                {c.status === 'awaiting' && !mine && <button className="btn small secondary" onClick={goConfirm}>Buka halaman konfirmasi</button>}
                {c.status === 'proposed' && <p className="muted">{otherName} belum menerima tugas ini.</p>}
                {c.status === 'rejected' && <p className="muted">Ubah tugasnya lalu ajukan lagi, atau hapus.</p>}
                {isOwner && (
                  <div className="row links">
                    <button className="linkbtn" onClick={() => { setEditing(c.id); setEditName(c.name); setEditWho(c.turn_user) }}>Ubah</button>
                    <button className="linkbtn danger" onClick={() => setToDelete(c)}>Hapus</button>
                  </div>
                )}
              </>
            )}
            </div>
          </details>
        )
      })}
      {isOwner && <ConfirmDialog open={adding} tone="primary" title="Tambah tugas" confirmLabel="Simpan" disabled={!newName.trim()}
        onClose={() => setAdding(false)} onConfirm={() => rpc('add_chore', { c_name: newName.trim(), assignee })}>
        <div className="field"><label htmlFor="nn">Nama tugas</label><input id="nn" required maxLength={60} placeholder="Contoh: Cuci piring" value={newName} onChange={(e) => setNewName(e.target.value)} /></div>
        <div className="field"><label htmlFor="nw">Siapa yang mulai?</label><WhoSelect id="nw" value={assignee} onChange={setAssignee} members={members} me={me} /></div>
        {other && <p className="caption">{otherName} akan diminta menerima tugas ini dulu. Kalau ditolak, tugas tidak jalan.</p>}
      </ConfirmDialog>}
      <ConfirmDialog open={!!toSkip} tone="primary" title="Lewati giliran?" confirmLabel="Kirim permintaan" disabled={!reason.trim()}
        onClose={() => setToSkip(null)} onConfirm={() => toSkip && rpc('request_skip', { c_id: toSkip.id, reason })}>
        <p>{otherName} akan diminta mengerjakan <strong>{toSkip?.name}</strong> kali ini. Setelah dia selesai, giliran kembali ke kamu.</p>
        <div className="field">
          <label htmlFor="skip-reason">Alasan</label>
          <input id="skip-reason" maxLength={120} placeholder="Contoh: lagi sakit, keluar kota" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
      </ConfirmDialog>
      <ConfirmDialog open={!!toDelete} title="Hapus tugas?" confirmLabel="Ya, hapus" onClose={() => setToDelete(null)} onConfirm={() => toDelete && rpc('delete_chore', { c_id: toDelete.id })}>
        <p>Tugas <strong>{toDelete?.name}</strong> akan hilang dari daftar kalian berdua. Riwayat yang sudah tercatat tetap ada.</p>
      </ConfirmDialog>
    </section>
  )
}
