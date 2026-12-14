import { useMeta } from '../meta'
import Logo from '../Logo'
import { usePrefs } from '../i18n'

export default function Privacy() {
  const { t } = usePrefs()
  useMeta('Kebijakan privasi | Gantian', 'Data apa yang disimpan Gantian, di mana disimpan, dan siapa yang bisa melihatnya.')
  return (
    <main className="page">
      <Logo />
      <h1>{t('Kebijakan privasi')}</h1>
      <div className="card">
        <h3>{t('Data yang disimpan')}</h3>
        <p>Email, kata sandi (disimpan dalam bentuk hash oleh Supabase Auth), nama tampilan, username, daftar tugas rumah, dan riwayat penyelesaian tugas.</p>
      </div>
      <div className="card">
        <h3>{t('Siapa yang bisa melihat')}</h3>
        <p>{t('Hanya dua orang di rumah yang sama. Rumah lain tidak bisa membaca atau mengubah data kamu. Aturan ini dijaga di sisi database.')}</p>
      </div>
      <div className="card">
        <h3>{t('Pihak ketiga')}</h3>
        <p>{t('Supabase menyimpan akun dan data. Vercel menjalankan situs dan menghitung kunjungan lewat Vercel Analytics tanpa cookie pelacak lintas situs. Tidak ada iklan dan data tidak dijual.')}</p>
      </div>
      <div className="card">
        <h3>{t('Hapus data')}</h3>
        <p>{t('Untuk menghapus akun dan seluruh datanya, hubungi pemilik situs ini lewat kontak yang kamu terima saat diundang.')}</p>
      </div>
    </main>
  )
}
