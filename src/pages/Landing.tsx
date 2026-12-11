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
          <p className="muted">Cuci piring, lipat baju, menyapu, buang sampah, beli galon. Tiap tugas punya giliran sendiri. Yang satu selesai, yang lain konfirmasi, lalu giliran pindah.</p>
          <div><Link className="btn" to="/masuk?daftar=1">Mulai berdua</Link></div>
        </section>
        <section className="card">
          <h2>Cara kerjanya</h2>
          <ol className="steps">
            <li><div><h3>Atur tugas dan giliran awal</h3><p className="muted">Kamu yang tentukan siapa mulai dari tugas mana.</p></div></li>
            <li><div><h3>Geser "sudah selesai"</h3><p className="muted">Setelah menyapu, geser tombolnya. Tugas masuk ke menu Konfirmasi partner.</p></div></li>
            <li><div><h3>Partner mengonfirmasi</h3><p className="muted">Kalau benar sudah dikerjakan, partner geser konfirmasi dan giliran berikutnya jadi miliknya.</p></div></li>
            <li><div><h3>Lihat riwayat dan hitungan adil</h3><p className="muted">Siapa mengerjakan apa dan kapan, lengkap dengan perbandingan per orang.</p></div></li>
          </ol>
        </section>
      </main>
      <Footer />
    </>
  )
}
