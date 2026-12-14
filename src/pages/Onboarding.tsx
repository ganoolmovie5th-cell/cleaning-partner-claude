import { FormEvent, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase'
import type { Gender, Rpc } from '../types'
import { GenderPicker } from '../Avatar'
import { usePrefs } from '../i18n'

const clean = (v: string) => v.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20)

export default function Onboarding({ session, rpc, err }: { session: Session; rpc: Rpc; err: string }) {
  const { t } = usePrefs()
  const meta = session.user.user_metadata as { full_name?: string; name?: string }
  const [mode, setMode] = useState<'new' | 'join'>('new')
  const [display, setDisplay] = useState(meta.full_name || meta.name || '')
  const [username, setUsername] = useState(clean((session.user.email ?? '').split('@')[0]))
  const [houseName, setHouseName] = useState('')
  const [code, setCode] = useState('')
  const [gender, setGender] = useState<Gender | null>(null)
  const [taken, setTaken] = useState<Gender | null>(null)

  useEffect(() => {
    setTaken(null)
    if (mode !== 'join' || code.trim().length < 8) return
    supabase.rpc('gender_for_code', { c: code }).then(({ data }) => {
      const t = (data as Gender | null) ?? null
      setTaken(t)
      setGender((g) => (g && g === t ? null : g))
    })
  }, [mode, code])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (mode === 'new') rpc('create_household', { h_name: houseName, d_name: display, u_name: username, g: gender })
    else rpc('join_household', { code, d_name: display, u_name: username, g: gender })
  }
  return (
    <main className="page">
      <div className="stack">
        <h2>{t('Satu langkah lagi')}</h2>
        <p className="muted">{t('Isi nama dan username, lalu buat rumah baru atau gabung ke rumah partnermu.')}</p>
      </div>
      <form className="card" onSubmit={submit}>
        <div className="field"><label htmlFor="d">{t('Nama kamu')}</label><input id="d" required maxLength={30} value={display} onChange={(e) => setDisplay(e.target.value)} /></div>
        <div className="field">
          <label htmlFor="u">{t('Username')}</label>
          <input id="u" required minLength={3} maxLength={20} autoCapitalize="none" value={username} onChange={(e) => setUsername(clean(e.target.value))} />
          <span className="caption muted">Untuk masuk. Huruf kecil, angka, dan _ (3 sampai 20 karakter).</span>
        </div>
        <div className="field">
          <span className="label" id="g-label">{t('Karakter kamu')}</span>
          <GenderPicker value={gender} onChange={setGender} taken={taken} />
          <span className="caption muted">{t('Satu rumah berisi satu cowok dan satu cewek.')}</span>
        </div>
        <div className="tabs two" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'new'} className="tab" onClick={() => setMode('new')}>{t('Buat rumah')}</button>
          <button type="button" role="tab" aria-selected={mode === 'join'} className="tab" onClick={() => setMode('join')}>{t('Gabung pakai kode')}</button>
        </div>
        {mode === 'new'
          ? <div className="field"><label htmlFor="h">{t('Nama rumah')}</label><input id="h" required maxLength={40} placeholder={t('Contoh: Rumah Kita')} value={houseName} onChange={(e) => setHouseName(e.target.value)} /><span className="caption muted">{t('Kamu jadi pemilik rumah: hanya kamu yang bisa menambah, mengubah, dan menghapus tugas.')}</span></div>
          : <div className="field"><label htmlFor="c">{t('Kode undangan')}</label><input id="c" required autoCapitalize="none" value={code} onChange={(e) => setCode(e.target.value)} /><span className="caption muted">{t('Minta kodenya ke pemilik rumah. Kamu akan menerima dan mengonfirmasi tugas.')}</span></div>}
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn" disabled={!gender}>{mode === 'new' ? t('Buat rumah') : t('Gabung')}</button>
      </form>
      <button className="btn ghost" onClick={() => supabase.auth.signOut()}>{t('Keluar')}</button>
    </main>
  )
}
