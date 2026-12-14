import { FormEvent, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { configured, supabase } from '../supabase'
import { useMeta } from '../meta'
import AuthLayout from '../AuthLayout'
import { PasswordField, PasswordRules } from '../PasswordField'
import { passwordOk } from '../password'
import { usePrefs } from '../i18n'

export default function Login({ session }: { session: Session | null }) {
  const { t } = usePrefs()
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
      else if (!data.session) setInfo(t('Kami sudah kirim email konfirmasi. Klik link di dalamnya, lalu masuk.'))
    } else {
      const email = await toEmail(ident)
      const { error } = email ? await supabase.auth.signInWithPassword({ email, password }) : { error: { message: 'Invalid login credentials' } }
      if (error) setErr(error.message === 'Invalid login credentials' ? t('Email, username, atau kata sandi salah.') : error.message)
    }
    setBusy(false)
  }

  const switchMode = () => { setSignup(!signup); setErr(''); setInfo(''); setPassword(''); setConfirm('') }
  return (
    <AuthLayout
      title={signup ? t('Buat akun') : t('Masuk')}
      subtitle={signup ? t('Satu akun untuk tiap orang. Setelah daftar, kamu buat rumah atau gabung ke rumah partner.') : t('Selamat datang kembali. Masuk untuk lihat giliran hari ini.')}
      footer={<p>{signup ? t('Sudah punya akun?') : t('Belum punya akun?')} <button type="button" className="linkbtn strong" onClick={switchMode}>{signup ? t('Masuk') : t('Daftar')}</button></p>}
    >
      {!configured && <p className="notice">{t('Situs ini belum tersambung ke database. Pemilik situs perlu mengisi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY.')}</p>}
      <form className="stack auth-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="ident">{signup ? t('Email') : t('Email atau username')}</label>
          <input id="ident" type={signup ? 'email' : 'text'} required autoComplete={signup ? 'email' : 'username'} autoCapitalize="none" value={ident} onChange={(e) => setIdent(e.target.value)} />
        </div>
        <div className="stack tight">
          <PasswordField label={t('Kata sandi')} value={password} onChange={setPassword} autoComplete={signup ? 'new-password' : 'current-password'} />
          {!signup && <Link className="linkbtn small-link" to="/lupa">{t('Lupa kata sandi?')}</Link>}
        </div>
        {signup && <>
          <PasswordRules value={password} />
          <PasswordField label={t('Ulangi kata sandi')} value={confirm} onChange={setConfirm} autoComplete="new-password" />
          {mismatch && <p className="error" role="alert">{t('Kata sandi belum sama.')}</p>}
        </>}
        {err && <p className="error" role="alert">{err}</p>}
        {info && <p className="notice" role="status">{info}</p>}
        <button className="btn" disabled={!canSubmit}>{busy ? t('Sebentar...') : signup ? t('Daftar') : t('Masuk')}</button>
      </form>
    </AuthLayout>
  )
}
