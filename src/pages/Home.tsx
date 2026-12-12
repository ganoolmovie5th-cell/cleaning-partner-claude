import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { useMeta } from '../meta'
import Slide from '../Slide'
import Logo from '../Logo'
import { Icon } from '../Icon'
import { Avatar } from '../Avatar'
import { Footer } from '../App'
import Onboarding from './Onboarding'
import { GenderGate } from './GenderGate'
import Chores from './Chores'
import Rumah, { CopyCode } from './Rumah'
import { ProofImage } from '../proof'
import Weekly from './Weekly'
import type { Chore, House, Log, Member } from '../types'

type Tab = 'tugas' | 'konfirmasi' | 'riwayat' | 'rumah'
const TABS: { key: Tab; label: string; icon: 'tugas' | 'inbox' | 'clock' | 'home' }[] = [
  { key: 'tugas', label: 'Tugas', icon: 'tugas' },
  { key: 'konfirmasi', label: 'Konfirmasi', icon: 'inbox' },
  { key: 'riwayat', label: 'Riwayat', icon: 'clock' },
  { key: 'rumah', label: 'Rumah', icon: 'home' },
]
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
      supabase.from('members').select('user_id,display_name,username,role,gender,username_changed').order('created_at'),
      supabase.from('chores').select('id,name,turn_user,status,proof_path,skip_reason,pending_turn').order('created_at'),
      supabase.from('logs').select('id,chore_name,done_by,confirmed_by,created_at,kind,proof_path,note').order('created_at', { ascending: false }).limit(300),
    ])
    const e = h.error || m.error || c.error || l.error
    if (e) setErr(/does not exist|could not find/i.test(e.message)
      ? 'Database belum diperbarui. Pemilik situs perlu menjalankan ulang supabase/schema.sql di Supabase SQL Editor.'
      : e.message)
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

  const rpc = async (fn: string, args: Record<string, unknown>) => {
    setErr('')
    const { error } = await supabase.rpc(fn, args)
    if (error) setErr(error.message)
    await load()
    return !error
  }

  const name = (id: string) => (id === me ? 'Kamu' : members.find((x) => x.user_id === id)?.display_name ?? 'Partner')
  const meMember = members.find((x) => x.user_id === me)
  const isOwner = meMember?.role === 'owner'
  const owner = members.find((x) => x.role === 'owner')
  const partner = members.find((x) => x.user_id !== me)
  const proposals = isOwner ? [] : chores.filter((c) => c.status === 'proposed')
  const toConfirm = chores.filter((c) => c.status === 'awaiting' && c.turn_user !== me)
  const skips = chores.filter((c) => c.status === 'skip_requested' && c.turn_user !== me)
  const turnChanges = isOwner ? [] : chores.filter((c) => c.pending_turn && c.status === 'todo')
  const pending = proposals.length + toConfirm.length + skips.length + turnChanges.length

  if (loading) return <div className="page" aria-busy="true"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>
  if (!house) return <Onboarding session={session} rpc={rpc} err={err} />
  if (meMember && !meMember.gender) return <GenderGate taken={partner?.gender ?? null} rpc={rpc} err={err} />

  return (
    <>
      <header className="topbar">
        <div className="row grow">
          <Logo size={36} />
          <div className="grow">
            <p className="caption muted">Rumah</p>
            <h1 className="house">{house.name}</h1>
          </div>
        </div>
        <button type="button" className="me" onClick={() => setTab('rumah')} aria-label={`Profil ${meMember?.display_name ?? ''}`}>
          <span className="me-text"><span className="caption muted">Halo,</span><strong>{meMember?.display_name}</strong></span>
          <Avatar gender={meMember?.gender} size={36} />
        </button>
      </header>
      <nav className="tabbar" aria-label="Menu utama">
        <div className="tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.key} role="tab" aria-selected={tab === t.key} className="tab" onClick={() => setTab(t.key)}>
              <Icon name={t.icon} size={22} />
              <span>{t.label}</span>
              {t.key === 'konfirmasi' && pending > 0 && <span className="badge" aria-label={`${pending} menunggu`}>{pending}</span>}
            </button>
          ))}
        </div>
      </nav>
      <main className="page">
        {isOwner && !partner && (
          <div className="notice stack">
            <span>Partner belum gabung. Kirim kode undangan ini:</span>
            <div className="row between"><span className="code">{house.invite_code}</span><CopyCode code={house.invite_code} /></div>
          </div>
        )}
        {err && <p className="error" role="alert">{err}</p>}

        {tab === 'tugas' && <Chores houseId={house.id} setErr={setErr} chores={chores} members={members} me={me} isOwner={!!isOwner} name={name} rpc={rpc} goConfirm={() => setTab('konfirmasi')} />}

        {tab === 'konfirmasi' && (
          <section className="stack">
            {pending === 0 && <p className="card muted">Tidak ada yang perlu kamu konfirmasi sekarang.</p>}
            {proposals.map((c) => (
              <div className="card" key={c.id}>
                <span className="chip wait" style={{ justifySelf: 'start' }}>Tugas baru</span>
                <h3>{c.name}</h3>
                <p className="muted">{owner?.display_name ?? 'Pemilik rumah'} mengajukan tugas ini. Giliran pertama: {name(c.turn_user)}. Mau diterima?</p>
                <Slide tone="secondary" label="Geser untuk menerima" doneLabel="Diterima" onDone={() => rpc('accept_chore', { c_id: c.id })} />
                <button className="btn small ghost" onClick={() => rpc('reject_chore', { c_id: c.id })}>Tolak tugas ini</button>
              </div>
            ))}
            {turnChanges.map((c) => (
              <div className="card" key={'t' + c.id}>
                <span className="chip wait" style={{ justifySelf: 'start' }}>Usul ganti giliran</span>
                <h3>{c.name}</h3>
                <p className="muted">{owner?.display_name ?? 'Pemilik rumah'} mengusulkan giliran pindah dari <strong>{name(c.turn_user)}</strong> ke <strong>{name(c.pending_turn!)}</strong>. Setuju?</p>
                <Slide tone="secondary" label="Geser untuk setuju ganti giliran" doneLabel="Disetujui" onDone={() => rpc('approve_turn_change', { c_id: c.id })} />
                <button className="btn small ghost" onClick={() => rpc('reject_turn_change', { c_id: c.id })}>Tolak, tetap {name(c.turn_user)}</button>
              </div>
            ))}
            {skips.map((c) => (
              <div className="card" key={c.id}>
                <span className="chip wait" style={{ justifySelf: 'start' }}>Minta dilewati</span>
                <h3>{c.name}</h3>
                <p className="muted">{name(c.turn_user)} minta kamu yang mengerjakan kali ini. Alasan: “{c.skip_reason}”. Setelah kamu selesai, giliran kembali ke {name(c.turn_user)}.</p>
                <Slide tone="secondary" label="Geser untuk setuju" doneLabel="Disetujui" onDone={() => rpc('approve_skip', { c_id: c.id })} />
                <button className="btn small ghost" onClick={() => rpc('reject_skip', { c_id: c.id })}>Tolak, tetap giliran {name(c.turn_user)}</button>
              </div>
            ))}
            {toConfirm.map((c) => (
              <div className="card" key={c.id}>
                <span className="chip wait" style={{ justifySelf: 'start' }}>Cek pekerjaan</span>
                <h3>{c.name}</h3>
                <p className="muted">{name(c.turn_user)} bilang tugas ini sudah selesai. Sudah benar?</p>
                {c.proof_path ? <ProofImage path={c.proof_path} alt={`Foto bukti ${c.name}`} /> : <p className="caption muted">Tanpa foto bukti.</p>}
                <Slide tone="secondary" label="Geser untuk konfirmasi" doneLabel="Terkonfirmasi" onDone={() => rpc('confirm_done', { c_id: c.id })} />
                <button className="btn small ghost" onClick={() => rpc('reject_done', { c_id: c.id })}>Belum selesai, kembalikan</button>
              </div>
            ))}
          </section>
        )}

        {tab === 'riwayat' && (
          <section className="stack">
            <Weekly logs={logs} members={members} me={me} name={name} />
            <h2>Hitungan adil</h2>
            <Fair logs={logs} members={members} me={me} name={name} />
            <h2>Riwayat</h2>
            {logs.length === 0 && <p className="card muted">Belum ada riwayat. Riwayat muncul setelah satu tugas dikonfirmasi.</p>}
            {logs.map((l) => (
              <div className="card" key={l.id}>
                <div className="row between"><h3>{l.chore_name}</h3><span className="caption muted">{fmt(l.created_at)}</span></div>
                {l.kind === 'skip'
                  ? <p className="muted"><span className="chip idle">Dilewati</span> {name(l.done_by)} minta dilewati{l.note ? ` (${l.note})` : ''}. Disetujui {name(l.confirmed_by)}.</p>
                  : <p className="muted">Dikerjakan oleh {name(l.done_by)}. Dikonfirmasi oleh {name(l.confirmed_by)}.</p>}
                {l.proof_path && <ProofImage small path={l.proof_path} alt={`Foto bukti ${l.chore_name}`} />}
              </div>
            ))}
          </section>
        )}

        {tab === 'rumah' && <Rumah house={house} members={members} me={me} isOwner={!!isOwner} session={session} rpc={rpc} />}
      </main>

      <Footer />
    </>
  )
}

function Fair({ logs, members, me, name }: { logs: Log[]; members: Member[]; me: string; name: (id: string) => string }) {
  const b = members.find((m) => m.user_id !== me)?.user_id
  const gOf = (id?: string) => members.find((m) => m.user_id === id)?.gender
  const count = (list: Log[], id?: string) => list.filter((l) => l.done_by === id).length
  const done = logs.filter((l) => l.kind !== 'skip')
  const byChore = [...new Set(done.map((l) => l.chore_name))]
  const row = (title: string, list: Log[]) => {
    const ca = count(list, me), cb = count(list, b), t = ca + cb || 1
    return (
      <div className="card" key={title}>
        <h3>{title}</h3>
        <div className="bar" role="img" aria-label={`${name(me)} ${ca}, ${b ? name(b) : 'Partner'} ${cb}`}>
          <span className="a" style={{ width: `${(ca / t) * 100}%` }} /><span className="b" style={{ width: `${(cb / t) * 100}%` }} />
        </div>
        <div className="legend caption">
          <span><Avatar gender={gOf(me)} size={18} />{name(me)}: {ca}</span>
          <span><Avatar gender={gOf(b)} size={18} />{b ? name(b) : 'Partner'}: {cb}</span>
        </div>
      </div>
    )
  }
  if (done.length === 0) return <p className="card muted">Hitungan muncul setelah tugas pertama dikonfirmasi.</p>
  return <>{row('Semua tugas', done)}{byChore.map((n) => row(n, done.filter((l) => l.chore_name === n)))}</>
}
