import { useMeta } from '../meta'
import Logo from '../Logo'

export default function Privacy() {
  useMeta('Kebijakan privasi | Gantian', 'Data apa yang disimpan Gantian, di mana disimpan, dan siapa yang bisa melihatnya.')
  return (
    <main className="page">
      <Logo />
      <h1>Kebijakan privasi</h1>
      <div className="card">
        <h3>Data yang disimpan</h3>
        <p>Email, kata sandi (disimpan dalam bentuk hash oleh Supabase Auth), nama tampilan, username, daftar tugas rumah, dan riwayat penyelesaian tugas.</p>
      </div>
      <div className="card">
        <h3>Siapa yang bisa melihat</h3>
        <p>Hanya dua orang di rumah yang sama. Rumah lain tidak bisa membaca atau mengubah data kamu. Aturan ini dijaga di sisi database.</p>
      </div>
      <div className="card">
        <h3>Pihak ketiga</h3>
        <p>Supabase menyimpan akun dan data. Kalau kamu masuk dengan Google, Google membagikan email dan nama akunmu ke Gantian, dan kami tidak membaca data Google lainnya. Vercel menjalankan situs dan menghitung kunjungan lewat Vercel Analytics tanpa cookie pelacak lintas situs. Tidak ada iklan dan data tidak dijual.</p>
      </div>
      <div className="card">
        <h3>Hapus data</h3>
        <p>Untuk menghapus akun dan seluruh datanya, hubungi pemilik situs ini lewat kontak yang kamu terima saat diundang.</p>
      </div>
    </main>
  )
}
