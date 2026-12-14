import { FormEvent, useEffect, useState } from 'react'
import ConfirmDialog from '../ConfirmDialog'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import { Icon } from '../Icon'
import { Avatar, GenderPicker } from '../Avatar'
import { PasswordField, PasswordRules } from '../PasswordField'
import { passwordOk } from '../password'
import type { House, Member, Rpc } from '../types'
import { usePrefs } from '../i18n'

export function CopyCode({ code }: { code: string }) {
  const { t } = usePrefs()
  const [ok, setOk] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); setOk(true); setTimeout(() => setOk(false), 1800) } catch { /* kode tetap terlihat */ }
  }
  return <button type="button" className="btn small ghost" onClick={copy} aria-live="polite"><Icon name={ok ? 'check' : 'copy'} size={18} />{ok ? t('Tersalin') : t('Salin')}</button>
}

export default function Rumah({ house, members, me, isOwner, session, rpc }: { house: House; members: Member[]; me: string; isOwner: boolean; session: Session; rpc: Rpc }) {
  const { t } = usePrefs()
  const [name, setName] = useState(house.name)
  const save = (e: FormEvent) => { e.preventDefault(); rpc('rename_household', { h_name: name }) }
  return (
    <section className="stack">
      <div className="card">
        <h3>{t('Nama rumah')}</h3>
        {isOwner ? (
          <form className="row" onSubmit={save}>
            <input aria-label={t('Nama rumah')} className="grow" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn small" disabled={name.trim() === house.name}>{t('Simpan')}</button>
          </form>
        ) : <p>{house.name}</p>}
      </div>
      <div className="card">
        <h3>{t('Anggota')}</h3>
        {members.map((m) => (
          <div className="row between" key={m.user_id}>
            <div className="row"><Avatar gender={m.gender} size={36} /><div><strong>{m.display_name}{m.user_id === me ? t(' (kamu)') : ''}</strong><p className="caption muted">@{m.username}</p></div></div>
            <span className={`chip ${m.role === 'owner' ? 'turn' : 'idle'}`}>{m.role === 'owner' ? t('Pemilik rumah') : t('Anggota')}</span>
          </div>
        ))}
        {!isOwner && <p className="caption muted">{t('Pemilik rumah yang mengatur tugas. Kamu menerima tugas baru dan mengonfirmasi tugas yang selesai.')}</p>}
      </div>
      <div className="card">
        <h3>{t('Karakter kamu')}</h3>
        <GenderPicker value={members.find((m) => m.user_id === me)?.gender ?? null} taken={members.find((m) => m.user_id !== me)?.gender ?? null} onChange={(g) => rpc('set_gender', { g })} />
        <p className="caption muted">{t('Satu rumah berisi satu cowok dan satu cewek, jadi karakter partner tidak bisa dipilih.')}</p>
      </div>
      {isOwner && (
        <div className="card">
          <h3>{t('Kode undangan')}</h3>
          {members.length < 2 ? <p className="muted">{t('Kirim kode ini ke partner. Dia pilih "Gabung pakai kode" setelah daftar.')}</p> : <p className="muted">{t('Rumah sudah berisi 2 orang.')}</p>}
          <div className="row between"><span className="code">{house.invite_code}</span><CopyCode code={house.invite_code} /></div>
        </div>
      )}
      <Appearance />
      <div className="card">
        <h3>{t('Akun')}</h3>
        <p className="muted">{session.user.email}</p>
        <Username member={members.find((m) => m.user_id === me)} rpc={rpc} />
        <ChangePassword />
        <button className="btn ghost" onClick={() => supabase.auth.signOut()}>{t('Keluar')}</button>
      </div>
    </section>
  )
}

function ChangePassword() {
  const { t } = usePrefs()
  const [pw, setPw] = useState('')
  const [again, setAgain] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setMsg('')
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) setErr(error.message)
    else { setMsg(t('Kata sandi sudah diganti.')); setPw(''); setAgain('') }
  }
  return (
    <details className="plain">
      <summary className="linkbtn">{t('Ubah kata sandi')}</summary>
      <form className="stack" onSubmit={submit}>
        <PasswordField label={t('Kata sandi baru')} value={pw} onChange={setPw} autoComplete="new-password" />
        <PasswordRules value={pw} />
        <PasswordField label={t('Ulangi kata sandi')} value={again} onChange={setAgain} autoComplete="new-password" />
        {err && <p className="error" role="alert">{err}</p>}
        {msg && <p className="notice" role="status">{msg}</p>}
        <button className="btn small" disabled={!passwordOk(pw) || pw !== again}>{t('Simpan kata sandi')}</button>
      </form>
    </details>
  )
}

function Username({ member, rpc }: { member?: Member; rpc: Rpc }) {
  const { t, tn } = usePrefs()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState('')
  const [state, setState] = useState<'idle' | 'checking' | 'ok' | 'taken' | 'invalid'>('idle')
  const [ask, setAsk] = useState(false)
  const clean = (v: string) => v.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20)

  useEffect(() => {
    if (!editing || !value) { setState('idle'); return }
    if (value.length < 3) { setState('invalid'); return }
    if (value === member?.username) { setState('idle'); return }
    setState('checking')
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc('username_available', { u: value })
      setState(data ? 'ok' : 'taken')
    }, 350)
    return () => clearTimeout(t)
  }, [value, editing, member?.username])

  if (!member) return null
  if (member.username_changed) return <p className="caption muted">{tn('Username: {u}. Sudah pernah diganti, jadi tidak bisa diganti lagi.', { u: <strong>@{member.username}</strong> })}</p>
  if (!editing) return (
    <div className="row between wrap">
      <span className="caption muted">{tn('Username: {u}', { u: <strong>@{member.username}</strong> })}</span>
      <button type="button" className="linkbtn" onClick={() => { setEditing(true); setValue(member.username) }}>{t('Ganti username')}</button>
    </div>
  )
  const msg = { idle: '', checking: t('Mengecek...'), ok: t('Username tersedia.'), taken: t('Username sudah dipakai orang lain.'), invalid: t('Minimal 3 karakter.') }[state]
  return (
    <div className="stack">
      <div className="field">
        <label htmlFor="un">{t('Username baru')}</label>
        <input id="un" autoCapitalize="none" maxLength={20} value={value} onChange={(e) => setValue(clean(e.target.value))} aria-describedby="un-msg" />
        <span id="un-msg" className={`caption ${state === 'ok' ? 'ok-text' : state === 'taken' || state === 'invalid' ? 'error' : 'muted'}`} aria-live="polite">{msg || 'Huruf kecil, angka, dan _. Hanya bisa diganti sekali.'}</span>
      </div>
      <div className="row">
        <button type="button" className="btn small" disabled={state !== 'ok'} onClick={() => setAsk(true)}>{t('Simpan')}</button>
        <button type="button" className="btn small ghost" onClick={() => setEditing(false)}>{t('Batal')}</button>
      </div>
      <ConfirmDialog open={ask} title={t('Ganti username?')} confirmLabel={t('Ya, ganti')} onClose={() => setAsk(false)}
        onConfirm={async () => { if (await rpc('change_username', { u: value })) setEditing(false) }}>
        <p>{tn('Username jadi {u}. Ini hanya bisa dilakukan sekali dan tidak bisa dibatalkan.', { u: <strong>@{value}</strong> })}</p>
      </ConfirmDialog>
    </div>
  )
}

function Appearance() {
  const { t, lang, setLang, theme, setTheme } = usePrefs()
  return (
    <div className="card">
      <h3>{t('Tampilan')}</h3>
      <div className="field">
        <span className="label">{t('Bahasa')}</span>
        <div className="tabs two" role="radiogroup" aria-label={t('Bahasa')}>
          <button type="button" role="radio" aria-checked={lang === 'id'} aria-selected={lang === 'id'} className="tab" onClick={() => setLang('id')}>Indonesia</button>
          <button type="button" role="radio" aria-checked={lang === 'en'} aria-selected={lang === 'en'} className="tab" onClick={() => setLang('en')}>English</button>
        </div>
      </div>
      <div className="field">
        <span className="label">{t('Tema')}</span>
        <div className="tabs two" role="radiogroup" aria-label={t('Tema')}>
          <button type="button" role="radio" aria-checked={theme === 'light'} aria-selected={theme === 'light'} className="tab" onClick={() => setTheme('light')}><Icon name="sun" size={18} />{t('Terang')}</button>
          <button type="button" role="radio" aria-checked={theme === 'dark'} aria-selected={theme === 'dark'} className="tab" onClick={() => setTheme('dark')}><Icon name="moon" size={18} />{t('Gelap')}</button>
        </div>
      </div>
    </div>
  )
}
