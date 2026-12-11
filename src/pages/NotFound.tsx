import { Link } from 'react-router-dom'
import { Footer } from '../App'
import { useMeta } from '../meta'

export default function NotFound() {
  useMeta('Halaman tidak ditemukan | Gantian', 'Halaman yang kamu cari tidak ada.', true)
  return (
    <>
      <main className="page" style={{ paddingTop: 'var(--spacing-xl)' }}>
        <h1>Halaman tidak ada.</h1>
        <p className="muted">Alamatnya mungkin salah ketik atau sudah dipindah.</p>
        <div><Link className="btn" to="/">Kembali ke beranda</Link></div>
      </main>
      <Footer />
    </>
  )
}
