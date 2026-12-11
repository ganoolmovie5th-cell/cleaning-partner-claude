import { FormEvent, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { configured, supabase } from '../supabase'
import { useMeta } from '../meta'

export default function Login({ session }: { session: Session | null }) {
  useMeta('Masuk atau daftar | Gantian', 'Masuk ke Gantian atau buat akun baru untuk mulai berbagi giliran tugas rumah.')
  const [params] = useSearchParams()
  const [signup, setSignup] = useState(params.get('daftar') === '1')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to="/" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr(''); setInfo(''); setBusy(true)
    const { data, error } = signup
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) setErr(error.message)
    else if (signup && !data.session) setInfo('Kami sudah kirim email konfirmasi. Klik link di dalamnya, lalu masuk.')
  }

  return (
    <main className="page">
      <Link to="/" className="brand">Gantian</Link>
      <div className="stack"><h2>{signup ? 'Buat akun' : 'Masuk'}</h2><p className="muted">{signup ? 'Tiap orang punya akun sendiri. Setelah itu kamu buat rumah atau gabung ke rumah partner.' : 'Selamat datang kembali.'}</p></div>
      {!configured && <p className="notice">Situs ini belum tersambung ke database. Pemilik situs perlu mengisi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.</p>}
      <form className="card" onSubmit={submit}>
        <label>Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Kata sandi<input type="password" required minLength={6} autoComplete={signup ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {err && <p className="error" role="alert">{err}</p>}
        {info && <p className="notice" role="status">{info}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Sebentar...' : signup ? 'Daftar' : 'Masuk'}</button>
      </form>
      <button className="btn ghost" onClick={() => { setSignup(!signup); setErr(''); setInfo('') }}>
        {signup ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
      </button>
    </main>
  )
}
