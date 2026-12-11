import { useState } from 'react'
import { GenderPicker } from '../Avatar'
import { supabase } from '../supabase'
import type { Gender, Rpc } from '../types'

// Untuk akun lama yang belum punya karakter.
export function GenderGate({ taken, rpc, err }: { taken: Gender | null; rpc: Rpc; err: string }) {
  const [g, setG] = useState<Gender | null>(null)
  return (
    <main className="page">
      <div className="stack">
        <h2>Pilih karakter kamu</h2>
        <p className="muted">Satu rumah berisi satu cowok dan satu cewek. Karakter ini tampil di samping namamu.</p>
      </div>
      <div className="card">
        <GenderPicker value={g} onChange={setG} taken={taken} />
        {err && <p className="error" role="alert">{err}</p>}
        <button className="btn" disabled={!g} onClick={() => g && rpc('set_gender', { g })}>Simpan</button>
      </div>
      <button className="btn ghost" onClick={() => supabase.auth.signOut()}>Keluar</button>
    </main>
  )
}
