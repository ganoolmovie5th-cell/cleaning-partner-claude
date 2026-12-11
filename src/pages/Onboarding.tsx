import { FormEvent, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import type { Rpc } from '../types'

const clean = (v: string) => v.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20)

export default function Onboarding({ session, rpc, err }: { session: Session; rpc: Rpc; err: string }) {
  const meta = session.user.user_metadata as { full_name?: string; name?: string }
  const [mode, setMode] = useState<'new' | 'join'>('new')
  const [display, setDisplay] = useState(meta.full_name || meta.name || '')
  const [username, setUsername] = useState(clean((session.user.email ?? '').split('@')[0]))
  const [houseName, setHouseName] = useState('')
  const [code, setCode] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (mode === 'new') rpc('create_household', { h_name: houseName, d_name: display, u_name: username })
    else rpc('join_household', { code, d_name: display, u_name: username })
  }
  return (
    <main className="page">
      <div className="stack">
        <h2>Satu langkah lagi</h2>
        <p className="muted">Isi nama dan username, lalu buat rumah baru atau gabung ke rumah partnermu.</p>
      </div>
      <form className="card" onSubmit={submit}>
        <div className="field"><label htmlFor="d">Nama kamu</label><input id="d" required maxLength={30} value={display} onChange={(e) => setDisplay(e.target.value)} /></div>
        <div className="field">
          <label htmlFor="u">Username</label>
          <input id="u" required minLength={3} maxLength={20} autoCapitalize="none" value={username} onChange={(e) => setUsername(clean(e.target.value))} />
          <span className="caption muted">Untuk masuk. Huruf kecil, angka, dan _ (3 sampai 20 karakter).</span>
        </div>
        <div className="tabs two" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'new'} className="tab" onClick={() => setMode('new')}>Buat rumah</button>
          <button type="button" role="tab" aria-selected={mode === 'join'} className="tab" onClick={() => setMode('join')}>Gabung pakai kode</button>
        </div>
        {mode === 'new'
          ? <div className="field"><label htmlFor="h">Nama rumah</label><input id="h" required maxLength={40} placeholder="Contoh: Rumah Kita" value={houseName} onChange={(e) => setHouseName(e.target.value)} /><span className="caption muted">Kamu jadi pemilik rumah: hanya kamu yang bisa menambah, mengubah, dan menghapus tugas.</span></div>
          : <div className="field"><label htmlFor="c">Kode undangan</label><input id="c" required autoCapitalize="none" value={code} onChange={(e) => setCode(e.target.value)} /><span className="caption muted">Minta kodenya ke pemilik rumah. Kamu akan menerima dan mengonfirmasi tugas.</span></div>}
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn">{mode === 'new' ? 'Buat rumah' : 'Gabung'}</button>
      </form>
      <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Keluar</button>
    </main>
  )
}
