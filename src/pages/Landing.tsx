import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Footer } from '../App'
import Logo from '../Logo'
import { Icon } from '../Icon'
import { useMeta } from '../meta'
import { usePrefs } from '../i18n'
import PrefsToggle from '../PrefsToggle'

export default function Landing() {
  useMeta('Gantian: giliran kerjaan rumah berdua, adil tanpa ribut', 'Atur giliran mencuci piring, menyapu, buang sampah, dan tugas rumah lain untuk berdua. Satu selesai, partner konfirmasi, giliran pindah.')
  const { t } = usePrefs()
  return (
    <div className="landing">
      <header className="lp-wrap lp-header">
        <Logo size={40} />
        <div className="row"><PrefsToggle /><Link className="btn small ghost" to="/masuk">{t('Masuk')}</Link></div>
      </header>
      <main>
        <section className="lp-wrap lp-hero">
          <div className="lp-copy">
            <span className="chip turn lp-eyebrow">{t('Untuk kamu dan partner')}</span>
            <h1>{t('Giliran kerjaan rumah, adil tanpa ribut.')}</h1>
            <p className="lp-lead">{t('Cuci piring, lipat baju, menyapu, buang sampah, beli galon. Setiap tugas punya giliran sendiri dan bergantian terus, jadi tidak ada lagi "kemarin kan aku".')}</p>
            <div className="lp-cta">
              <Link className="btn" to="/masuk?daftar=1">{t('Mulai berdua')}</Link>
              <span className="caption muted">{t('Gratis. Cukup dua akun.')}</span>
            </div>
            <ul className="lp-points">
              <li><span className="lp-ico"><Icon name="tugas" size={20} /></span><span><strong>{t('Giliran otomatis')}</strong><br />{t('Selesai satu, giliran pindah ke partner.')}</span></li>
              <li><span className="lp-ico"><Icon name="camera" size={20} /></span><span><strong>{t('Bukti, bukan janji')}</strong><br />{t('Partner konfirmasi, bisa pakai foto.')}</span></li>
              <li><span className="lp-ico"><Icon name="clock" size={20} /></span><span><strong>{t('Hitungan adil')}</strong><br />{t('Riwayat dan ringkasan tiap minggu.')}</span></li>
            </ul>
          </div>
          <figure className="phone">
            <DemoVideo />
          </figure>
        </section>

        <section className="lp-wrap lp-steps" aria-labelledby="cara">
          <div className="lp-section-head">
            <h2 id="cara">{t('Cara kerjanya')}</h2>
            <p className="muted">{t('Empat langkah. Setelah itu tinggal geser.')}</p>
          </div>
          <ol className="lp-step-grid">
            <li className="card"><span className="lp-num">1</span><h3>{t('Isi tugas dan tentukan siapa mulai')}</h3><p className="muted">{t('Tambah tugas apa saja. Kamu yang menentukan giliran pertamanya.')}</p></li>
            <li className="card"><span className="lp-num">2</span><h3>{t('Selesai? Geser tombolnya')}</h3><p className="muted">{t('Tugas langsung masuk ke menu Konfirmasi partner.')}</p></li>
            <li className="card"><span className="lp-num">3</span><h3>{t('Partner memastikan')}</h3><p className="muted">{t('Kalau sudah dikerjakan, dia konfirmasi dan giliran berikutnya jadi miliknya. Kalau belum, tugas kembali ke kamu.')}</p></li>
            <li className="card"><span className="lp-num">4</span><h3>{t('Cek riwayat dan hitungan adil')}</h3><p className="muted">{t('Siapa mengerjakan apa dan kapan, plus perbandingan jumlah per orang.')}</p></li>
          </ol>
        </section>

        <section className="lp-wrap lp-final">
          <h2>{t('Siap berhenti debat soal piring kotor?')}</h2>
          <Link className="btn" to="/masuk?daftar=1">{t('Mulai berdua')}</Link>
        </section>
      </main>
      <Footer wide />
    </div>
  )
}

// Autoplay tanpa suara dan berulang. Kalau pengguna minta animasi dikurangi, video diam dengan tombol play.
function DemoVideo() {
  const { t } = usePrefs()
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { v.controls = true; return }
    v.play().catch(() => { v.controls = true })
  }, [])
  return (
    <video ref={ref} className="phone-screen" muted loop playsInline preload="metadata" poster="/demo-poster.jpg" width={390} height={844}
      aria-label={t('Video demo: menggeser tugas selesai, partner mengonfirmasi dengan foto bukti, riwayat dan hitungan adil, lalu minta lewati giliran')}>
      <source src="/demo.mp4" type="video/mp4" />
    </video>
  )
}
