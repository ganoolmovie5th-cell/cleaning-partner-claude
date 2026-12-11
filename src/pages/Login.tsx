import { FormEvent, useState } from 'react'
import { Navigate, useSearchParams } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { configured, supabase } from '../supabase'
import { useMeta } from '../meta'
import Logo from '../Logo'
import { GoogleIcon } from '../Icon'
import { PasswordField, PasswordRules } from '../PasswordField'
import { passwordOk } from '../password'

export default function Login({ session }: { session: Session | null }) {
  useMeta('Masuk atau daftar | Gantian', 'Masuk ke Gantian atau buat akun baru untuk mulai berbagi giliran tugas rumah.')
  const [params] = useSearchParams()
  const [signup, setSignup] = useState(params.get('daftar') === '1')
  const [ident, setIdent] = useState('') // email atau username
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to="/" replace />

  const mismatch = signup && confirm !== '' && confirm !== password
  const canSubmit = !busy && (!signup || (passwordOk(password) && confirm === password))

  const toEmail = async (value: string) => {
    const v = value.trim()
    if (v.includes('@')) return v
    const { data } = await supabase.rpc('email_for_username', { u: v })
    return (data as string | null) ?? ''
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr(''); setInfo(''); setBusy(true)
    if (signup) {
      const { data, error } = await supabase.auth.signUp({ email: ident.trim(), password })
      if (error) setErr(error.message)
      else if (!data.session) setInfo('Kami sudah kirim email konfirmasi. Klik link di dalamnya, lalu masuk.')
    } else {
      const email = await toEmail(ident)
      const { error } = email ? await supabase.auth.signInWithPassword({ email, password }) : { error: { message: 'Invalid login credentials' } }
      if (error) setErr(error.message === 'Invalid login credentials' ? 'Email, username, atau kata sandi salah.' : error.message)
    }
    setBusy(false)
  }

  async function google() {
    setErr('')
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
    if (error) setErr(error.message)
  }

  async function forgot() {
    setErr(''); setInfo('')
    if (!ident.trim()) { setErr('Isi email atau username dulu, lalu klik Lupa kata sandi.'); return }
    const email = await toEmail(ident)
    if (email) await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset` })
    setInfo('Kalau akunnya ada, link untuk membuat kata sandi baru sudah dikirim ke emailnya.')
  }

  return (
    <main className="page">
      <Logo />
      <div className="stack">
        <h2>{signup ? 'Buat akun' : 'Masuk'}</h2>
        <p className="muted">{signup ? 'Tiap orang punya akun sendiri. Setelah itu kamu buat rumah atau gabung ke rumah partner.' : 'Selamat datang kembali.'}</p>
      </div>
      {!configured && <p className="notice">Situs ini belum tersambung ke database. Pemilik situs perlu mengisi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.</p>}
      <div className="card">
        <button type="button" className="btn ghost google" onClick={google}><GoogleIcon />Lanjutkan dengan Google</button>
        <div className="or"><span>atau pakai {signup ? 'email' : 'email / username'}</span></div>
        <form className="stack" onSubmit={submit}>
          <div className="field">
            <label htmlFor="ident">{signup ? 'Email' : 'Email atau username'}</label>
            <input id="ident" type={signup ? 'email' : 'text'} required autoComplete={signup ? 'email' : 'username'} autoCapitalize="none" value={ident} onChange={(e) => setIdent(e.target.value)} />
          </div>
          <PasswordField label="Kata sandi" value={password} onChange={setPassword} autoComplete={signup ? 'new-password' : 'current-password'} />
          {signup && <>
            <PasswordRules value={password} />
            <PasswordField label="Ulangi kata sandi" value={confirm} onChange={setConfirm} autoComplete="new-password" />
            {mismatch && <p className="error" role="alert">Kata sandi belum sama.</p>}
          </>}
          {!signup && <button type="button" className="linkbtn" style={{ justifySelf: 'start' }} onClick={forgot}>Lupa kata sandi?</button>}
          {err && <p className="error" role="alert">{err}</p>}
          {info && <p className="notice" role="status">{info}</p>}
          <button className="btn" disabled={!canSubmit}>{busy ? 'Sebentar...' : signup ? 'Daftar' : 'Masuk'}</button>
        </form>
      </div>
      <button className="btn ghost" onClick={() => { setSignup(!signup); setErr(''); setInfo(''); setPassword(''); setConfirm('') }}>
        {signup ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar'}
      </button>
    </main>
  )
}
