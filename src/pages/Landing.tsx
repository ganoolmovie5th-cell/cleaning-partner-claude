import { Link } from 'react-router-dom'
import { Footer } from '../App'
import { useMeta } from '../meta'

export default function Landing() {
  useMeta('Gantian: giliran kerjaan rumah berdua, adil tanpa ribut', 'Atur giliran mencuci piring, menyapu, buang sampah, dan tugas rumah lain untuk berdua. Satu selesai, partner konfirmasi, giliran pindah.')
  return (
    <>
      <header className="topbar"><span className="brand">Gantian</span><Link className="btn small ghost" to="/masuk">Masuk</Link></header>
      <main className="page">
        <section className="hero">
          <h1>Giliran kerjaan rumah, adil tanpa ribut.</h1>
          <p className="muted">Cuci piring, lipat baju, menyapu, buang sampah, beli galon. Setiap tugas punya giliran sendiri dan bergantian terus, jadi tidak ada lagi "kemarin kan aku".</p>
          <div className="row wrap"><Link className="btn" to="/masuk?daftar=1">Mulai berdua</Link><Link className="btn ghost" to="/masuk">Sudah punya akun</Link></div>
          <div className="card preview" aria-hidden="true">
            <div className="row between"><h3>Menyapu</h3><span className="chip turn">Giliran kamu</span></div>
            <div className="slide"><div className="slide-label">Geser kalau sudah selesai</div><div className="slide-thumb"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></div></div>
          </div>
        </section>
        <section className="card">
          <h2>Cara kerjanya</h2>
          <ol className="steps">
            <li><div><h3>Isi tugas dan tentukan siapa mulai</h3><p className="muted">Tambah tugas apa saja. Kamu yang menentukan giliran pertamanya.</p></div></li>
            <li><div><h3>Selesai? Geser tombolnya</h3><p className="muted">Tugas langsung masuk ke menu Konfirmasi partner.</p></div></li>
            <li><div><h3>Partner memastikan</h3><p className="muted">Kalau memang sudah dikerjakan, dia konfirmasi dan giliran berikutnya jadi miliknya. Kalau belum, tugas kembali ke kamu.</p></div></li>
            <li><div><h3>Cek riwayat dan hitungan adil</h3><p className="muted">Siapa mengerjakan apa dan kapan, plus perbandingan jumlah per orang.</p></div></li>
          </ol>
        </section>
      </main>
      <Footer />
    </>
  )
}
