import { FormEvent, useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { useMeta } from '../meta'
import Slide from '../Slide'
import { Footer } from '../App'

type Member = { user_id: string; display_name: string }
type Chore = { id: string; name: string; turn_user: string; status: 'todo' | 'awaiting' }
type Log = { id: string; chore_name: string; done_by: string; confirmed_by: string; created_at: string }
type House = { id: string; name: string; invite_code: string }
type Tab = 'tugas' | 'konfirmasi' | 'riwayat' | 'adil'

const fmt = (iso: string) => new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export default function Home({ session }: { session: Session }) {
  useMeta('Giliran tugas | Gantian', 'Daftar giliran tugas rumah tangga kamu dan partner.', true)
  const me = session.user.id
  const [loading, setLoading] = useState(true)
  const [house, setHouse] = useState<House | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [chores, setChores] = useState<Chore[]>([])
  const [logs, setLogs] = useState<Log[]>([])
  const [tab, setTab] = useState<Tab>('tugas')
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    const [h, m, c, l] = await Promise.all([
      supabase.from('households').select('id,name,invite_code').maybeSingle(),
      supabase.from('members').select('user_id,display_name').order('created_at'),
      supabase.from('chores').select('id,name,turn_user,status').order('created_at'),
      supabase.from('logs').select('id,chore_name,done_by,confirmed_by,created_at').order('created_at', { ascending: false }).limit(300),
    ])
    const e = h.error || m.error || c.error || l.error
    if (e) setErr(e.message)
    setHouse(h.data as House | null)
    setMembers((m.data ?? []) as Member[])
    setChores((c.data ?? []) as Chore[])
    setLogs((l.data ?? []) as Log[])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 15000)
    const vis = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', vis) }
  }, [load])

  async function rpc(fn: string, args: Record<string, unknown>) {
    setErr('')
    const { error } = await supabase.rpc(fn, args)
    if (error) setErr(error.message)
    await load()
  }

  const name = (id: string) => (id === me ? 'Kamu' : members.find((x) => x.user_id === id)?.display_name ?? 'Partner')
  const partner = members.find((x) => x.user_id !== me)
  const toConfirm = chores.filter((c) => c.status === 'awaiting' && c.turn_user !== me)

  if (loading) return <div className="page" aria-busy="true"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>
  if (!house) return <Onboarding rpc={rpc} err={err} />

  return (
    <>
      <header className="topbar">
        <div><span className="brand">{house.name}</span><p className="caption muted">Halo, {members.find((x) => x.user_id === me)?.display_name}</p></div>
        <button className="btn small ghost" onClick={() => supabase.auth.signOut()}>Keluar</button>
      </header>
      <main className="page">
        {!partner && (
          <div className="notice">Partner belum gabung. Suruh dia daftar, lalu masukkan kode ini: <span className="code">{house.invite_code}</span></div>
        )}
        {err && <p className="error" role="alert">{err}</p>}
        <div className="tabs" role="tablist">
          {([['tugas', 'Tugas'], ['konfirmasi', 'Konfirmasi'], ['riwayat', 'Riwayat'], ['adil', 'Adil']] as [Tab, string][]).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} className="tab" onClick={() => setTab(k)}>
              {label}{k === 'konfirmasi' && toConfirm.length > 0 && <span className="badge">{toConfirm.length}</span>}
            </button>
          ))}
        </div>

        {tab === 'tugas' && <Chores chores={chores} members={members} me={me} name={name} rpc={rpc} goConfirm={() => setTab('konfirmasi')} onChanged={load} />}
        {tab === 'konfirmasi' && (
          <section className="stack">
            {toConfirm.length === 0 && <p className="card muted">Tidak ada yang perlu kamu konfirmasi sekarang.</p>}
            {toConfirm.map((c) => (
              <div className="card" key={c.id}>
                <h3>{c.name}</h3>
                <p className="muted">{name(c.turn_user)} bilang tugas ini sudah selesai. Sudah benar?</p>
                <Slide tone="secondary" label="Geser untuk konfirmasi" onDone={() => rpc('confirm_done', { c_id: c.id })} />
                <button className="btn small ghost" onClick={() => rpc('reject_done', { c_id: c.id })}>Belum selesai, kembalikan</button>
              </div>
            ))}
          </section>
        )}
        {tab === 'riwayat' && (
          <section className="stack">
            {logs.length === 0 && <p className="card muted">Belum ada riwayat. Riwayat muncul setelah satu tugas dikonfirmasi.</p>}
            {logs.map((l) => (
              <div className="card" key={l.id}>
                <div className="row between"><h3>{l.chore_name}</h3><span className="caption muted">{fmt(l.created_at)}</span></div>
                <p className="muted">Dikerjakan oleh {name(l.done_by)}. Dikonfirmasi oleh {name(l.confirmed_by)}.</p>
              </div>
            ))}
          </section>
        )}
        {tab === 'adil' && <Fair logs={logs} members={members} me={me} name={name} />}
      </main>
      <Footer />
    </>
  )
}

function Onboarding({ rpc, err }: { rpc: (fn: string, a: Record<string, unknown>) => Promise<void>; err: string }) {
  const [mode, setMode] = useState<'new' | 'join'>('new')
  const [display, setDisplay] = useState('')
  const [houseName, setHouseName] = useState('')
  const [code, setCode] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (mode === 'new') rpc('create_household', { h_name: houseName, d_name: display })
    else rpc('join_household', { code, d_name: display })
  }
  return (
    <main className="page">
      <div className="stack"><h2>Satu langkah lagi</h2><p className="muted">Buat rumah baru, atau gabung ke rumah partnermu pakai kode undangan.</p></div>
      <div className="tabs" role="tablist" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <button role="tab" aria-selected={mode === 'new'} className="tab" onClick={() => setMode('new')}>Buat rumah</button>
        <button role="tab" aria-selected={mode === 'join'} className="tab" onClick={() => setMode('join')}>Gabung pakai kode</button>
      </div>
      <form className="card" onSubmit={submit}>
        <label>Nama kamu<input required maxLength={30} value={display} onChange={(e) => setDisplay(e.target.value)} /></label>
        {mode === 'new'
          ? <label>Nama rumah<input required maxLength={40} placeholder="Contoh: Rumah Kita" value={houseName} onChange={(e) => setHouseName(e.target.value)} /></label>
          : <label>Kode undangan<input required value={code} onChange={(e) => setCode(e.target.value)} /></label>}
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn">{mode === 'new' ? 'Buat rumah' : 'Gabung'}</button>
      </form>
      <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Keluar</button>
    </main>
  )
}

function Chores({ chores, members, me, name, rpc, goConfirm, onChanged }: {
  chores: Chore[]; members: Member[]; me: string; name: (id: string) => string
  rpc: (fn: string, a: Record<string, unknown>) => Promise<void>; goConfirm: () => void; onChanged: () => void
}) {
  const [newName, setNewName] = useState('')
  const [assignee, setAssignee] = useState(me)
  const [editing, setEditing] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [editWho, setEditWho] = useState(me)

  const add = async (e: FormEvent) => {
    e.preventDefault()
    await rpc('add_chore', { c_name: newName.trim(), assignee })
    setNewName('')
  }
  const save = async (id: string) => {
    await rpc('edit_chore', { c_id: id, c_name: editName.trim(), assignee: editWho })
    setEditing(null)
  }
  const remove = async (c: Chore) => {
    if (!confirm(`Hapus tugas "${c.name}"?`)) return
    const { error } = await supabase.from('chores').delete().eq('id', c.id)
    if (error) alert(error.message)
    onChanged()
  }

  const rank = (c: Chore) => (c.turn_user === me && c.status === 'todo' ? 0 : c.status === 'awaiting' && c.turn_user !== me ? 1 : 2)
  const sorted = [...chores].sort((a, b) => rank(a) - rank(b))
  const myTurns = chores.filter((c) => c.turn_user === me && c.status === 'todo').length
  return (
    <section className="stack">
      {chores.length > 0 && <p className="muted">{myTurns > 0 ? `${myTurns} tugas menunggu kamu.` : 'Semua tugas kamu sudah beres. Santai dulu.'}</p>}
      {chores.length === 0 && <p className="card muted">Belum ada tugas. Tambahkan yang pertama, misalnya "Cuci piring".</p>}
      {sorted.map((c) => {
        const mine = c.turn_user === me
        return (
          <div className={`card ${mine && c.status === 'todo' ? 'mine' : ''}`} key={c.id}>
            {editing === c.id ? (
              <div className="stack">
                <label>Nama tugas<input value={editName} maxLength={60} onChange={(e) => setEditName(e.target.value)} /></label>
                <label>Giliran sekarang<select value={editWho} onChange={(e) => setEditWho(e.target.value)}>
                  {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.user_id === me ? `${m.display_name} (kamu)` : m.display_name}</option>)}
                </select></label>
                <div className="row"><button className="btn small" onClick={() => save(c.id)}>Simpan</button><button className="btn small ghost" onClick={() => setEditing(null)}>Batal</button></div>
              </div>
            ) : (
              <>
                <div className="row between">
                  <h3>{c.name}</h3>
                  <span className={`chip ${c.status === 'awaiting' ? 'wait' : mine ? 'turn' : 'idle'}`}>
                    {c.status === 'awaiting' ? 'Menunggu konfirmasi' : mine ? 'Giliran kamu' : `Giliran ${name(c.turn_user)}`}
                  </span>
                </div>
                {c.status === 'todo' && mine && <Slide label="Geser kalau sudah selesai" onDone={() => rpc('mark_done', { c_id: c.id })} />}
                {c.status === 'todo' && !mine && <p className="muted">Menunggu {name(c.turn_user)} mengerjakan.</p>}
                {c.status === 'awaiting' && mine && <p className="muted">Menunggu {name(members.find((m) => m.user_id !== me)?.user_id ?? '')} mengonfirmasi.</p>}
                {c.status === 'awaiting' && !mine && <button className="btn small secondary" onClick={goConfirm}>Buka halaman konfirmasi</button>}
                <div className="row links">
                  <button className="linkbtn" onClick={() => { setEditing(c.id); setEditName(c.name); setEditWho(c.turn_user) }}>Ubah</button>
                  <button className="linkbtn danger" onClick={() => remove(c)}>Hapus</button>
                </div>
              </>
            )}
          </div>
        )
      })}
      <details className="card muted-bg add">
        <summary><h3>+ Tambah tugas</h3></summary>
        <form className="stack" onSubmit={add}>
        <label>Nama tugas<input required maxLength={60} placeholder="Contoh: Cuci piring" value={newName} onChange={(e) => setNewName(e.target.value)} /></label>
        <label>Siapa yang mulai?<select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
          {members.map((m) => <option key={m.user_id} value={m.user_id}>{m.user_id === me ? `${m.display_name} (kamu)` : m.display_name}</option>)}
        </select></label>
        <button className="btn">Simpan tugas</button>
        </form>
      </details>
    </section>
  )
}

function Fair({ logs, members, me, name }: { logs: Log[]; members: Member[]; me: string; name: (id: string) => string }) {
  const a = members.find((m) => m.user_id === me)?.user_id ?? me
  const b = members.find((m) => m.user_id !== me)?.user_id
  const count = (list: Log[], id?: string) => list.filter((l) => l.done_by === id).length
  const byChore = [...new Set(logs.map((l) => l.chore_name))]
  const Row = ({ title, list }: { title: string; list: Log[] }) => {
    const ca = count(list, a), cb = count(list, b), t = ca + cb || 1
    return (
      <div className="card">
        <h3>{title}</h3>
        <div className="bar" role="img" aria-label={`${name(a)} ${ca}, ${b ? name(b) : 'Partner'} ${cb}`}>
          <span className="a" style={{ width: `${(ca / t) * 100}%` }} /><span className="b" style={{ width: `${(cb / t) * 100}%` }} />
        </div>
        <div className="legend caption">
          <span><i className="dot a" />{name(a)}: {ca}</span>
          <span><i className="dot b" />{b ? name(b) : 'Partner'}: {cb}</span>
        </div>
      </div>
    )
  }
  if (logs.length === 0) return <p className="card muted">Belum ada data. Hitungan muncul setelah tugas pertama dikonfirmasi.</p>
  return (
    <section className="stack">
      <Row title="Semua tugas" list={logs} />
      {byChore.map((n) => <Row key={n} title={n} list={logs.filter((l) => l.chore_name === n)} />)}
    </section>
  )
}
