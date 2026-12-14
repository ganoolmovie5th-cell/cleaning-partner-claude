import { FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useMeta } from '../meta'
import AuthLayout from '../AuthLayout'
import { Icon } from '../Icon'
import { usePrefs } from '../i18n'

export default function Forgot() {
  const { t, tn } = usePrefs()
  useMeta('Lupa kata sandi | Gantian', 'Kirim link untuk membuat kata sandi baru ke email akun Gantian kamu.', true)
  const [ident, setIdent] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState('')
  const [err, setErr] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    setErr(''); setBusy(true)
    let email = ident.trim()
    if (!email.includes('@')) {
      const { data } = await supabase.rpc('email_for_username', { u: email })
      email = (data as string | null) ?? ''
    }
    if (email) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset` })
      if (error) {
        setErr(/rate|limit|seconds/i.test(error.message)
          ? t('Terlalu sering meminta link. Tunggu beberapa menit, lalu coba lagi.')
          : t('Email belum bisa dikirim. Coba lagi nanti atau hubungi pemilik situs.'))
        setBusy(false)
        return
      }
    }
    setSent(ident.trim()); setBusy(false)
  }

  const back = <Link className="linkbtn strong back" to="/masuk"><Icon name="back" size={16} stroke={2.5} />{t('Kembali ke halaman masuk')}</Link>
  if (sent) return (
    <AuthLayout title={t('Cek emailmu')} footer={back}>
      <div className="sent" role="status">
        <div className="sent-icon"><Icon name="mail" size={30} /></div>
        <p className="muted">{tn('Kalau {email} terdaftar, kami sudah mengirim link untuk membuat kata sandi baru.', { email: <span className="email">{sent}</span> })}</p>
        <ol>
          <li>{t('Buka email dari Supabase Auth. Kalau tidak ada, cek folder Spam atau Promosi.')}</li>
          <li>{t('Klik link di dalamnya dalam 1 jam.')}</li>
          <li>{t('Buat kata sandi baru, lalu kamu langsung masuk.')}</li>
        </ol>
        <button type="button" className="btn ghost" onClick={() => setSent('')}>{t('Belum dapat email? Kirim ulang')}</button>
      </div>
    </AuthLayout>
  )
  return (
    <AuthLayout title={t('Lupa kata sandi')} subtitle={t('Masukkan email atau username. Kami kirim link untuk membuat kata sandi baru ke email akunmu.')} footer={back}>
      <form className="stack auth-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="f">{t('Email atau username')}</label>
          <input id="f" required autoCapitalize="none" autoComplete="username" value={ident} onChange={(e) => setIdent(e.target.value)} />
        </div>
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? t('Sebentar...') : t('Kirim link')}</button>
      </form>
    </AuthLayout>
  )
}
