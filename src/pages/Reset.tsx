import { FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { useMeta } from '../meta'
import Logo from '../Logo'
import { PasswordField, PasswordRules } from '../PasswordField'
import { passwordOk } from '../password'

export default function Reset({ session }: { session: Session | null }) {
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
    <main className="page">
      <Logo />
      <h2>Link tidak valid</h2>
      <p className="muted">Link reset sudah kedaluwarsa atau sudah dipakai. Minta link baru dari halaman masuk.</p>
      <div><Link className="btn" to="/masuk">Ke halaman masuk</Link></div>
    </main>
  )
  return (
    <main className="page">
      <Logo />
      <h2>Buat kata sandi baru</h2>
      <form className="card" onSubmit={submit}>
        <PasswordField label="Kata sandi baru" value={password} onChange={setPassword} autoComplete="new-password" />
        <PasswordRules value={password} />
        <PasswordField label="Ulangi kata sandi" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        {confirm !== '' && confirm !== password && <p className="error" role="alert">Kata sandi belum sama.</p>}
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn" disabled={!passwordOk(password) || confirm !== password}>Simpan kata sandi</button>
      </form>
    </main>
  )
}
