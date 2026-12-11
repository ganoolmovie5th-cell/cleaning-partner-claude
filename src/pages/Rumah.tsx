import { FormEvent, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { Icon } from '../Icon'
import { Avatar, GenderPicker } from '../Avatar'
import { PasswordField, PasswordRules } from '../PasswordField'
import { passwordOk } from '../password'
import type { House, Member, Rpc } from '../types'

export function CopyCode({ code }: { code: string }) {
  const [ok, setOk] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setOk(true); setTimeout(() => setOk(false), 1800) } catch { /* kode tetap terlihat */ }
  }
  return <button type="button" className="btn small ghost" onClick={copy} aria-live="polite"><Icon name={ok ? 'check' : 'copy'} size={18} />{ok ? 'Tersalin' : 'Salin'}</button>
}

export default function Rumah({ house, members, me, isOwner, session, rpc }: { house: House; members: Member[]; me: string; isOwner: boolean; session: Session; rpc: Rpc }) {
  const [name, setName] = useState(house.name)
  const save = (e: FormEvent) => { e.preventDefault(); rpc('rename_household', { h_name: name }) }
  return (
    <section className="stack">
      <div className="card">
        <h3>Nama rumah</h3>
        {isOwner ? (
          <form className="row" onSubmit={save}>
            <input aria-label="Nama rumah" className="grow" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn small" disabled={name.trim() === house.name}>Simpan</button>
          </form>
        ) : <p>{house.name}</p>}
      </div>
      <div className="card">
        <h3>Anggota</h3>
        {members.map((m) => (
          <div className="row between" key={m.user_id}>
            <div className="row"><Avatar gender={m.gender} size={36} /><div><strong>{m.display_name}{m.user_id === me ? ' (kamu)' : ''}</strong><p className="caption muted">@{m.username}</p></div></div>
            <span className={`chip ${m.role === 'owner' ? 'turn' : 'idle'}`}>{m.role === 'owner' ? 'Pemilik rumah' : 'Anggota'}</span>
          </div>
        ))}
        {!isOwner && <p className="caption muted">Pemilik rumah yang mengatur tugas. Kamu menerima tugas baru dan mengonfirmasi tugas yang selesai.</p>}
      </div>
      <div className="card">
        <h3>Karakter kamu</h3>
        <GenderPicker value={members.find((m) => m.user_id === me)?.gender ?? null} taken={members.find((m) => m.user_id !== me)?.gender ?? null} onChange={(g) => rpc('set_gender', { g })} />
        <p className="caption muted">Satu rumah berisi satu cowok dan satu cewek, jadi karakter partner tidak bisa dipilih.</p>
      </div>
      {isOwner && (
        <div className="card">
          <h3>Kode undangan</h3>
          {members.length < 2 ? <p className="muted">Kirim kode ini ke partner. Dia pilih "Gabung pakai kode" setelah daftar.</p> : <p className="muted">Rumah sudah berisi 2 orang.</p>}
          <div className="row between"><span className="code">{house.invite_code}</span><CopyCode code={house.invite_code} /></div>
        </div>
      )}
      <div className="card">
        <h3>Akun</h3>
        <p className="muted">{session.user.email}</p>
        <ChangePassword />
        <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Keluar</button>
      </div>
    </section>
  )
}

function ChangePassword() {
  const [pw, setPw] = useState('')
  const [again, setAgain] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setMsg('')
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) setErr(error.message)
    else { setMsg('Kata sandi sudah diganti.'); setPw(''); setAgain('') }
  }
  return (
    <details className="plain">
      <summary className="linkbtn">Ubah kata sandi</summary>
      <form className="stack" onSubmit={submit}>
        <PasswordField label="Kata sandi baru" value={pw} onChange={setPw} autoComplete="new-password" />
        <PasswordRules value={pw} />
        <PasswordField label="Ulangi kata sandi" value={again} onChange={setAgain} autoComplete="new-password" />
        {err && <p className="error" role="alert">{err}</p>}
        {msg && <p className="notice" role="status">{msg}</p>}
        <button className="btn small" disabled={!passwordOk(pw) || pw !== again}>Simpan kata sandi</button>
      </form>
    </details>
  )
}
