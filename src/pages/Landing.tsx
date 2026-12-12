import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Footer } from '../App'
import Logo from '../Logo'
import { Icon } from '../Icon'
import { useMeta } from '../meta'

export default function Landing() {
  useMeta('Gantian: giliran kerjaan rumah berdua, adil tanpa ribut', 'Atur giliran mencuci piring, menyapu, buang sampah, dan tugas rumah lain untuk berdua. Satu selesai, partner konfirmasi, giliran pindah.')
  return (
    <div className="landing">
      <header className="lp-wrap lp-header">
        <Logo size={40} />
        <Link className="btn small ghost" to="/masuk">Masuk</Link>
      </header>
      <main>
        <section className="lp-wrap lp-hero">
          <div className="lp-copy">
            <span className="chip turn lp-eyebrow">Untuk kamu dan partner</span>
            <h1>Giliran kerjaan rumah, adil tanpa ribut.</h1>
            <p className="lp-lead">Cuci piring, lipat baju, menyapu, buang sampah, beli galon. Setiap tugas punya giliran sendiri dan bergantian terus, jadi tidak ada lagi "kemarin kan aku".</p>
            <div className="lp-cta">
              <Link className="btn" to="/masuk?daftar=1">Mulai berdua</Link>
              <span className="caption muted">Gratis. Cukup dua akun.</span>
            </div>
            <ul className="lp-points">
              <li><span className="lp-ico"><Icon name="tugas" size={20} /></span><span><strong>Giliran otomatis</strong><br />Selesai satu, giliran pindah ke partner.</span></li>
              <li><span className="lp-ico"><Icon name="camera" size={20} /></span><span><strong>Bukti, bukan janji</strong><br />Partner konfirmasi, bisa pakai foto.</span></li>
              <li><span className="lp-ico"><Icon name="clock" size={20} /></span><span><strong>Hitungan adil</strong><br />Riwayat dan ringkasan tiap minggu.</span></li>
            </ul>
          </div>
          <figure className="phone">
            <DemoVideo />
            <figcaption className="caption muted">Tampilan setelah masuk. 28 detik, tanpa suara.</figcaption>
          </figure>
        </section>

        <section className="lp-wrap lp-steps" aria-labelledby="cara">
          <div className="lp-section-head">
            <h2 id="cara">Cara kerjanya</h2>
            <p className="muted">Empat langkah. Setelah itu tinggal geser.</p>
          </div>
          <ol className="lp-step-grid">
            <li className="card"><span className="lp-num">1</span><h3>Isi tugas dan tentukan siapa mulai</h3><p className="muted">Tambah tugas apa saja. Kamu yang menentukan giliran pertamanya.</p></li>
            <li className="card"><span className="lp-num">2</span><h3>Selesai? Geser tombolnya</h3><p className="muted">Tugas langsung masuk ke menu Konfirmasi partner.</p></li>
            <li className="card"><span className="lp-num">3</span><h3>Partner memastikan</h3><p className="muted">Kalau sudah dikerjakan, dia konfirmasi dan giliran berikutnya jadi miliknya. Kalau belum, tugas kembali ke kamu.</p></li>
            <li className="card"><span className="lp-num">4</span><h3>Cek riwayat dan hitungan adil</h3><p className="muted">Siapa mengerjakan apa dan kapan, plus perbandingan jumlah per orang.</p></li>
          </ol>
        </section>

        <section className="lp-wrap lp-final">
          <h2>Siap berhenti debat soal piring kotor?</h2>
          <Link className="btn" to="/masuk?daftar=1">Mulai berdua</Link>
        </section>
      </main>
      <Footer wide />
    </div>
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
