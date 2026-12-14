import { FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { useMeta } from '../meta'
import AuthLayout from '../AuthLayout'
import { PasswordField, PasswordRules } from '../PasswordField'
import { passwordOk } from '../password'
import { usePrefs } from '../i18n'

export default function Reset({ session }: { session: Session | null }) {
  const { t } = usePrefs()
  useMeta('Kata sandi baru | Gantian', 'Buat kata sandi baru untuk akun Gantian kamu.', true)
  const nav = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [err, setErr] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ password })
    if (error) setErr(error.message)
    else nav('/', { replace: true })
  }

  if (!session) return (
    <AuthLayout title={t('Link tidak valid')} subtitle={t('Link reset sudah kedaluwarsa atau sudah dipakai. Minta link baru dari halaman masuk.')}>
      <Link className="btn" to="/lupa">{t('Minta link baru')}</Link>
    </AuthLayout>
  )
  return (
    <AuthLayout title={t('Buat kata sandi baru')} subtitle={t('Setelah disimpan, kamu langsung masuk.')}>
      <form className="stack auth-form" onSubmit={submit}>
        <PasswordField label={t('Kata sandi baru')} value={password} onChange={setPassword} autoComplete="new-password" />
        <PasswordRules value={password} />
        <PasswordField label={t('Ulangi kata sandi')} value={confirm} onChange={setConfirm} autoComplete="new-password" />
        {confirm !== '' && confirm !== password && <p className="error" role="alert">{t('Kata sandi belum sama.')}</p>}
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn" disabled={!passwordOk(password) || confirm !== password}>{t('Simpan kata sandi')}</button>
      </form>
    </AuthLayout>
  )
}
