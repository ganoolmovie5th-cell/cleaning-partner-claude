import { FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabase'
import { useMeta } from '../meta'
import Logo from '../Logo'

export default function Forgot() {
  useMeta('Lupa kata sandi | Gantian', 'Kirim link untuk membuat kata sandi baru ke email akun Gantian kamu.', true)
  const [ident, setIdent] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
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
          ? 'Terlalu sering meminta link. Tunggu beberapa menit, lalu coba lagi.'
          : 'Email belum bisa dikirim. Coba lagi nanti atau hubungi pemilik situs.')
        setBusy(false)
        return
      }
    }
    setSent(true); setBusy(false)
  }

  return (
    <main className="page">
      <Logo />
      {sent ? (
        <>
          <div className="stack">
            <h2>Cek emailmu</h2>
            <p className="muted">Kalau akunnya ada, link untuk membuat kata sandi baru sudah dikirim. Cek juga folder spam. Link hanya berlaku sebentar.</p>
            <p className="muted">Daftar lewat Google? Kamu tidak punya kata sandi di sini. Masuk saja dengan tombol Google.</p>
          </div>
          <div><Link className="btn" to="/masuk">Kembali ke halaman masuk</Link></div>
        </>
      ) : (
        <>
          <div className="stack">
            <h2>Lupa kata sandi</h2>
            <p className="muted">Masukkan email atau username. Kami kirim link untuk membuat kata sandi baru ke email akunmu.</p>
          </div>
          <form className="card" onSubmit={submit}>
            <div className="field">
              <label htmlFor="f">Email atau username</label>
              <input id="f" required autoCapitalize="none" autoComplete="username" value={ident} onChange={(e) => setIdent(e.target.value)} />
            </div>
            {err && <p className="error" role="alert">{err}</p>}
            <button className="btn" disabled={busy}>{busy ? 'Sebentar...' : 'Kirim link'}</button>
          </form>
          <Link className="btn ghost" to="/masuk">Kembali ke halaman masuk</Link>
        </>
      )}
    </main>
  )
}
