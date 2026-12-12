import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Footer } from '../App'
import Logo from '../Logo'
import { useMeta } from '../meta'

export default function Landing() {
  useMeta('Gantian: giliran kerjaan rumah berdua, adil tanpa ribut', 'Atur giliran mencuci piring, menyapu, buang sampah, dan tugas rumah lain untuk berdua. Satu selesai, partner konfirmasi, giliran pindah.')
  return (
    <>
      <header className="topbar wide"><Logo /><Link className="btn small ghost" to="/masuk">Masuk</Link></header>
      <main className="page wide">
        <section className="hero landing-hero">
          <div className="stack hero-text">
            <h1>Giliran kerjaan rumah, adil tanpa ribut.</h1>
            <p className="muted">Cuci piring, lipat baju, menyapu, buang sampah, beli galon. Setiap tugas punya giliran sendiri dan bergantian terus, jadi tidak ada lagi "kemarin kan aku".</p>
            <div><Link className="btn" to="/masuk?daftar=1">Mulai berdua</Link></div>
          </div>
          <figure className="phone">
            <DemoVideo />
            <figcaption className="caption muted">Isi aplikasinya setelah masuk, 28 detik.</figcaption>
          </figure>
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

// Autoplay tanpa suara dan berulang. Kalau pengguna minta animasi dikurangi, video diam dengan tombol play.
function DemoVideo() {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v.controls = true; return }
    v.play().catch(() => { v.controls = true })
  }, [])
  return (
    <video ref={ref} className="phone-screen" muted loop playsInline preload="metadata" poster="/demo-poster.jpg" width={390} height={844}
      aria-label="Video demo: menggeser tugas selesai, partner mengonfirmasi dengan foto bukti, riwayat dan hitungan adil, lalu minta lewati giliran">
      <source src="/demo.mp4" type="video/mp4" />
    </video>
  )
}
