import { FormEvent, useRef, useState } from 'react'
import Slide from '../Slide'
import { Avatar } from '../Avatar'
import ConfirmDialog from '../ConfirmDialog'
import type { Chore, Member, Rpc } from '../types'

function WhoSelect({ id, value, onChange, members, me }: { id: string; value: string; onChange: (v: string) => void; members: Member[]; me: string }) {
  return (
    <div className="select">
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.user_id === me ? `${m.display_name} (kamu)` : m.display_name}</option>)}
      </select>
    </div>
  )
}

export default function Chores({ chores, members, me, isOwner, name, rpc, goConfirm }: {
  chores: Chore[]; members: Member[]; me: string; isOwner: boolean; name: (id: string) => string
  rpc: Rpc; goConfirm: () => void
}) {
  const other = members.find((m) => m.user_id !== me)
  const otherName = other?.display_name ?? 'Partner'
  const [newName, setNewName] = useState('')
  const [assignee, setAssignee] = useState(me)
  const [editing, setEditing] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editWho, setEditWho] = useState(me)
  const addRef = useRef<HTMLDetailsElement>(null)

  const visible = chores.filter((c) => isOwner || (c.status !== 'proposed' && c.status !== 'rejected'))
  const rank = (c: Chore) => (c.turn_user === me && c.status === 'todo' ? 0 : c.status === 'awaiting' && c.turn_user !== me ? 1 : c.status === 'rejected' ? 2 : 3)
  const sorted = [...visible].sort((a, b) => rank(a) - rank(b))
  const myTurns = visible.filter((c) => c.turn_user === me && c.status === 'todo').length

  const add = async (e: FormEvent) => {
    e.preventDefault()
    if (await rpc('add_chore', { c_name: newName.trim(), assignee })) {
      setNewName('')
      if (addRef.current) addRef.current.open = false
    }
  }
  const save = async (id: string) => { if (await rpc('edit_chore', { c_id: id, c_name: editName.trim(), assignee: editWho })) setEditing(null) }
  const [toDelete, setToDelete] = useState<Chore | null>(null)

  const chip = (c: Chore) => {
    if (c.status === 'proposed') return <span className="chip wait">Menunggu {otherName} menerima</span>
    if (c.status === 'rejected') return <span className="chip wait">Ditolak {otherName}</span>
    if (c.status === 'awaiting') return <span className="chip wait">Menunggu konfirmasi</span>
    const g = members.find((m) => m.user_id === c.turn_user)?.gender
    return c.turn_user === me
      ? <span className="chip turn"><Avatar gender={g} size={20} />Giliran kamu</span>
      : <span className="chip idle"><Avatar gender={g} size={20} />Giliran {name(c.turn_user)}</span>
  }

  return (
    <section className="stack">
      {visible.length > 0 && <p className="muted">{myTurns > 0 ? `${myTurns} tugas menunggu kamu.` : 'Semua tugas kamu sudah beres. Santai dulu.'}</p>}
      {visible.length === 0 && <p className="card muted">{isOwner ? 'Belum ada tugas. Tambahkan yang pertama, misalnya "Cuci piring".' : 'Belum ada tugas. Pemilik rumah yang menambahkan tugas, nanti kamu tinggal menerimanya.'}</p>}
      {sorted.map((c) => {
        const mine = c.turn_user === me
        return (
          <div className={`card ${mine && c.status === 'todo' ? 'mine' : ''}`} key={c.id}>
            {editing === c.id ? (
              <div className="stack">
                <div className="field"><label htmlFor={`en-${c.id}`}>Nama tugas</label><input id={`en-${c.id}`} value={editName} maxLength={60} onChange={(e) => setEditName(e.target.value)} /></div>
                <div className="field"><label htmlFor={`ew-${c.id}`}>Giliran sekarang</label><WhoSelect id={`ew-${c.id}`} value={editWho} onChange={setEditWho} members={members} me={me} /></div>
                {c.status === 'rejected' && <p className="caption muted">Setelah disimpan, tugas diajukan lagi ke {otherName}.</p>}
                <div className="row"><button className="btn small" onClick={() => save(c.id)}>Simpan</button><button className="btn small ghost" onClick={() => setEditing(null)}>Batal</button></div>
              </div>
            ) : (
              <>
                <div className="row between"><h3>{c.name}</h3>{chip(c)}</div>
                {c.status === 'todo' && mine && <Slide label="Geser kalau sudah selesai" doneLabel="Selesai" onDone={() => rpc('mark_done', { c_id: c.id })} />}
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
        )
      })}
      {isOwner && (
        <details className="card muted-bg add" ref={addRef}>
          <summary><span className="plus" aria-hidden="true" /><h3>Tambah tugas</h3></summary>
          <form className="stack" onSubmit={add}>
            <div className="field"><label htmlFor="nn">Nama tugas</label><input id="nn" required maxLength={60} placeholder="Contoh: Cuci piring" value={newName} onChange={(e) => setNewName(e.target.value)} /></div>
            <div className="field"><label htmlFor="nw">Siapa yang mulai?</label><WhoSelect id="nw" value={assignee} onChange={setAssignee} members={members} me={me} /></div>
            {other && <p className="caption muted">{otherName} akan diminta menerima tugas ini dulu. Kalau ditolak, tugas tidak jalan.</p>}
            <button className="btn">Simpan tugas</button>
          </form>
        </details>
      )}
      <ConfirmDialog open={!!toDelete} title="Hapus tugas?" confirmLabel="Ya, hapus" onClose={() => setToDelete(null)} onConfirm={() => toDelete && rpc('delete_chore', { c_id: toDelete.id })}>
        <p>Tugas <strong>{toDelete?.name}</strong> akan hilang dari daftar kalian berdua. Riwayat yang sudah tercatat tetap ada.</p>
      </ConfirmDialog>
    </section>
  )
}
