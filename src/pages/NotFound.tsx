import { Link } from 'react-router-dom'
import { Footer } from '../App'
import { useMeta } from '../meta'
import { usePrefs } from '../i18n'

export default function NotFound() {
  const { t } = usePrefs()
  useMeta('Halaman tidak ditemukan | Gantian', 'Halaman yang kamu cari tidak ada.', true)
  return (
    <>
      <main className="page" style={{ paddingTop: 'var(--spacing-xl)' }}>
        <h1>{t('Halaman tidak ada.')}</h1>
        <p className="muted">{t('Alamatnya mungkin salah ketik atau sudah dipindah.')}</p>
        <div><Link className="btn" to="/">{t('Kembali ke beranda')}</Link></div>
      </main>
      <Footer />
    </>
  )
}
