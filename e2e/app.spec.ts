import { expect, Page, test } from '@playwright/test'

const OWNER = '11111111-1111-1111-1111-111111111111'
const PARTNER = '22222222-2222-2222-2222-222222222222'
const members = [
  { user_id: OWNER, display_name: 'Aku', username: 'aku', role: 'owner', gender: 'cowok', username_changed: false },
  { user_id: PARTNER, display_name: 'Dia', username: 'dia', role: 'member', gender: 'cewek', username_changed: true },
]
const C = { proof_path: null, skip_reason: null, pending_turn: null, status_since: new Date().toISOString() }
const chores = [
  { id: 'c1', name: 'Menyapu', turn_user: OWNER, status: 'todo', ...C },
  { id: 'c2', name: 'Cuci piring', turn_user: PARTNER, status: 'todo', ...C },
  { id: 'c3', name: 'Lipat baju', turn_user: PARTNER, status: 'proposed', ...C },
]
const openCard = (page: Page, name: string) => page.locator('details.chore summary').filter({ has: page.getByRole('heading', { name, exact: true }) }).click()
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

async function mock(page: Page, me: string, mem: unknown[] = members, ch: unknown[] = chores, lg: unknown[] = [], cm: unknown[] = []) {
  await page.addInitScript(([id]) => {
    localStorage.setItem('sb-localhost-auth-token', JSON.stringify({
      access_token: 'x.y.z', refresh_token: 'r', token_type: 'bearer', expires_in: 86400,
      expires_at: Math.floor(Date.now() / 1000) + 86400, user: { id, aud: 'authenticated', email: 'a@b.c' },
    }))
  }, [me])
  const calls: string[] = []
  const json = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  await page.route('**/rest/v1/households*', (r) => r.fulfill(json({ id: 'h', name: 'Rumah Kita', invite_code: 'abc12345' })))
  await page.route('**/rest/v1/members*', (r) => r.fulfill(json(mem)))
  await page.route('**/rest/v1/chores*', (r) => r.fulfill(json(ch)))
  await page.route('**/rest/v1/logs*', (r) => r.fulfill(json(lg)))
  await page.route('**/rest/v1/comments*', (r) => r.fulfill(json(cm)))
  await page.route('**/storage/v1/object/sign/**', (r) => r.fulfill(json({ signedURL: '/object/sign/proofs/x.jpg?token=t' })))
  await page.route('**/storage/v1/object/sign/proofs/x.jpg*', (r) => r.fulfill({ path: 'public/og.png' }))
  await page.route('**/storage/v1/object/proofs/**', (r) => { calls.push('upload:' + new URL(r.request().url()).pathname.split('/proofs/')[1]); r.fulfill(json({ Key: 'x' })) })
  await page.route('**/rest/v1/rpc/*', (r) => { calls.push(new URL(r.request().url()).pathname.split('/').pop()!); r.fulfill(json(null)) })
  return calls
}

test('landing: CTA terlihat, hanya satu jalur masuk, tanpa scroll horizontal', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const cta = page.getByRole('link', { name: 'Mulai berdua' }).first()
  await expect(cta).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Sudah punya akun' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Gantian, ke beranda' })).toBeVisible()
  const video = page.locator('video.phone-screen')
  await expect(video).toBeVisible()
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState >= 2 && v.videoWidth > 0)).toBe(true)
  await expect(page.locator('footer')).not.toContainText('Gantian')
  expect(await noOverflow(page)).toBe(true)
  await cta.click()
  await expect(page).toHaveURL(/\/masuk\?daftar=1/)
  await expect(page.getByRole('heading', { name: 'Buat akun' })).toBeVisible()
  expect(errors).toEqual([])
})

test('daftar: aturan kata sandi, konfirmasi, tampil/sembunyi', async ({ page }) => {
  await page.goto('/masuk?daftar=1')
  await expect(page.getByRole('button', { name: /Google/ })).toHaveCount(0)
  await page.getByLabel('Email', { exact: true }).fill('a@b.co')
  const pw = page.getByLabel('Kata sandi', { exact: true })
  const again = page.getByLabel('Ulangi kata sandi')
  const submit = page.getByRole('button', { name: 'Daftar', exact: true })
  await pw.fill('abcdefghijkl'); await again.fill('abcdefghijkl')
  await expect(submit).toBeDisabled()
  await pw.fill('Abcdefghij1!'); await again.fill('Abcdefghij1?')
  await expect(page.getByText('Kata sandi belum sama.')).toBeVisible()
  await expect(submit).toBeDisabled()
  await again.fill('Abcdefghij1!')
  await expect(submit).toBeEnabled()
  await expect(pw).toHaveAttribute('type', 'password')
  await page.getByRole('button', { name: 'Tampilkan kata sandi' }).first().click()
  await expect(pw).toHaveAttribute('type', 'text')
  expect(await noOverflow(page)).toBe(true)
})

test('masuk: bisa pakai email atau username', async ({ page }) => {
  await page.goto('/masuk')
  await expect(page.getByLabel('Email atau username')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Lupa kata sandi?' })).toBeVisible()
})

test('404 dan privasi', async ({ page }) => {
  await page.goto('/tidak-ada')
  await expect(page.getByRole('heading', { name: 'Halaman tidak ada.' })).toBeVisible()
  await page.getByRole('link', { name: 'Kembali ke beranda' }).click()
  await page.getByRole('link', { name: 'Kebijakan privasi' }).click()
  await expect(page).toHaveURL(/\/privasi/)
  await expect(page).toHaveTitle(/privasi/i)
})

test('SEO: judul, deskripsi dan canonical berbeda per halaman yang boleh diindeks', async ({ page }) => {
  const seen = new Map<string, string>()
  for (const path of ['/', '/masuk', '/privasi']) {
    await page.goto(path)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://www.gantian.web.id${path}`)
    const title = await page.title()
    const desc = (await page.locator('meta[name="description"]').getAttribute('content')) ?? ''
    expect(seen.has(title), `judul ganda di ${path}: ${title}`).toBe(false)
    expect(seen.has(desc), `deskripsi ganda di ${path}`).toBe(false)
    seen.set(title, path)
    seen.set(desc, path)
  }
})
test('pemilik: kartu tertutup, tombol tambah di atas membuka popup, geser selesai', async ({ page }) => {
  const calls = await mock(page, OWNER)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Menyapu' })).toBeVisible()
  await expect(page.getByText('Menunggu Dia menerima')).toBeVisible()
  const slide = page.getByRole('button', { name: 'Geser kalau sudah selesai' })
  await expect(slide).toBeHidden()
  expect(await noOverflow(page)).toBe(true)
  const addBtn = page.getByRole('button', { name: 'Tambah tugas' })
  const firstCard = page.locator('details.chore').first()
  expect((await addBtn.boundingBox())!.y).toBeLessThan((await firstCard.boundingBox())!.y)
  await addBtn.click()
  const dlg = page.getByRole('dialog', { name: 'Tambah tugas' })
  await expect(dlg.getByRole('button', { name: 'Simpan', exact: true })).toBeDisabled()
  await dlg.getByLabel('Nama tugas').fill('Buang sampah')
  await dlg.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect.poll(() => calls).toContain('add_chore')
  await openCard(page, 'Menyapu')
  await expect(page.getByRole('button', { name: 'Ubah' }).first()).toBeVisible()
  await slide.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Selesai', { exact: true })).toBeVisible()
  await expect.poll(() => calls).toContain('mark_done')
})

test('ubah giliran jadi usulan, partner setuju di Konfirmasi', async ({ page }) => {
  const calls = await mock(page, OWNER)
  await page.goto('/')
  await openCard(page, 'Menyapu')
  await page.getByRole('button', { name: 'Ubah' }).first().click()
  await page.getByLabel('Giliran sekarang').selectOption({ label: 'Dia' })
  await expect(page.getByText(/baru berlaku setelah dia setuju/)).toBeVisible()
  await page.getByRole('button', { name: 'Simpan', exact: true }).click()
  await expect.poll(() => calls).toContain('edit_chore')
})

test('partner melihat usulan ganti giliran dan menyetujui', async ({ page }) => {
  const ch = [{ id: 'c1', name: 'Menyapu', turn_user: OWNER, status: 'todo', ...C, pending_turn: PARTNER }]
  const calls = await mock(page, PARTNER, members, ch)
  await page.goto('/')
  await expect(page.getByText('Usul ganti giliran')).toBeVisible()
  await page.getByRole('tab', { name: /Konfirmasi/ }).click()
  await expect(page.getByText(/mengusulkan giliran pindah dari/)).toBeVisible()
  await page.getByRole('button', { name: 'Geser untuk setuju ganti giliran' }).focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => calls).toContain('approve_turn_change')
})

test('partner: tidak bisa tambah/ubah/hapus, menerima tugas baru di Konfirmasi', async ({ page }) => {
  const calls = await mock(page, PARTNER)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Cuci piring' })).toBeVisible()
  await expect(page.getByText('Tambah tugas')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Ubah' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Hapus' })).toHaveCount(0)
  await expect(page.getByText('Lipat baju')).toHaveCount(0)
  await page.getByRole('tab', { name: /Konfirmasi/ }).click()
  await expect(page.getByRole('heading', { name: 'Lipat baju' })).toBeVisible()
  await page.getByRole('button', { name: 'Tolak tugas ini' }).click()
  await expect.poll(() => calls).toContain('reject_chore')
  await page.getByRole('button', { name: 'Geser untuk menerima' }).focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => calls).toContain('accept_chore')
  await page.getByRole('tab', { name: 'Rumah' }).click()
  await expect(page.getByText('Kode undangan')).toHaveCount(0)
})

test('pemilik: kode undangan bisa disalin', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await mock(page, OWNER)
  await page.goto('/')
  await page.getByRole('tab', { name: 'Rumah' }).click()
  await page.getByRole('button', { name: 'Salin' }).click()
  await expect(page.getByRole('button', { name: 'Tersalin' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('abc12345')
})

test('lupa kata sandi: kirim link lalu halaman reset menerima kata sandi baru', async ({ page }) => {
  const recover: string[] = []
  await page.route('**/auth/v1/recover*', (r) => { recover.push(r.request().postData() ?? ''); r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }) })
  await page.goto('/masuk')
  await page.getByRole('link', { name: 'Lupa kata sandi?' }).click()
  await expect(page.getByRole('heading', { name: 'Lupa kata sandi' })).toBeVisible()
  await page.getByLabel('Email atau username').fill('a@b.co')
  await page.getByRole('button', { name: 'Kirim link' }).click()
  await expect(page.getByRole('heading', { name: 'Cek emailmu' })).toBeVisible()
  await expect(page.getByText('a@b.co')).toBeVisible()
  expect(recover.join()).toContain('a@b.co')
})

test('reset: form kata sandi baru dengan aturan', async ({ page }) => {
  await mock(page, OWNER)
  await page.goto('/reset')
  const submit = page.getByRole('button', { name: 'Simpan kata sandi' })
  await page.getByLabel('Kata sandi baru').fill('lemah')
  await expect(submit).toBeDisabled()
  await page.getByLabel('Kata sandi baru').fill('Abcdefghij1!')
  await page.getByLabel('Ulangi kata sandi').fill('Abcdefghij1!')
  await expect(submit).toBeEnabled()
})

test('karakter: akun tanpa karakter diminta memilih, karakter partner terkunci', async ({ page }) => {
  const calls = await mock(page, OWNER, [{ ...members[0], gender: null }, members[1]])
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Pilih karakter kamu' })).toBeVisible()
  await expect(page.getByRole('radio', { name: /Cewek/ })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Simpan' })).toBeDisabled()
  await page.getByRole('radio', { name: /Cowok/ }).click()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect.poll(() => calls).toContain('set_gender')
})

test('karakter: tab Rumah menampilkan picker dengan pilihan partner terkunci', async ({ page }) => {
  await mock(page, OWNER)
  await page.goto('/')
  await page.getByRole('tab', { name: 'Rumah' }).click()
  await expect(page.getByRole('radio', { name: /Cowok/ })).toBeChecked()
  await expect(page.getByRole('radio', { name: /Cewek/ })).toBeDisabled()
})

test('pemilik: ubah nama rumah memanggil rename_household, menu tab di atas daftar tugas', async ({ page }) => {
  const calls = await mock(page, OWNER)
  await page.goto('/')
  const tabsY = (await page.getByRole('tablist').boundingBox())!.y
  const choreY = (await page.getByRole('heading', { name: 'Menyapu' }).boundingBox())!.y
  expect(tabsY).toBeLessThan(choreY)
  await page.getByRole('tab', { name: 'Rumah' }).click()
  await page.getByLabel('Nama rumah').fill('Rumah Baru')
  await page.getByRole('button', { name: 'Simpan' }).first().click()
  await expect.poll(() => calls).toContain('rename_household')
})

test('database lama: pesan jelas kalau kolom belum ada', async ({ page }) => {
  await mock(page, OWNER)
  await page.route('**/rest/v1/members*', (r) => r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ code: '42703', message: 'column members.gender does not exist' }) }))
  await page.goto('/')
  await expect(page.getByText(/Database belum diperbarui/)).toBeVisible()
})

test('hapus tugas lewat popup, bukan confirm() bawaan browser', async ({ page }) => {
  const calls = await mock(page, OWNER)
  let nativeDialog = false
  page.on('dialog', (d) => { nativeDialog = true; d.dismiss() })
  await page.goto('/')
  await openCard(page, 'Menyapu')
  await page.getByRole('button', { name: 'Hapus' }).first().click()
  const dlg = page.getByRole('dialog', { name: 'Hapus tugas?' })
  await expect(dlg).toBeVisible()
  await dlg.getByRole('button', { name: 'Batal' }).click()
  await expect(dlg).toBeHidden()
  expect(calls).not.toContain('delete_chore')
  await page.getByRole('button', { name: 'Hapus' }).first().click()
  await dlg.getByRole('button', { name: 'Ya, hapus' }).click()
  await expect.poll(() => calls).toContain('delete_chore')
  expect(nativeDialog).toBe(false)
})

test('username: cek ketersediaan, konfirmasi sekali, partner yang sudah ganti tidak bisa lagi', async ({ page }) => {
  const calls = await mock(page, OWNER)
  await page.unroute('**/rest/v1/rpc/*')
  await page.route('**/rest/v1/rpc/*', async (r) => {
    const fn = new URL(r.request().url()).pathname.split('/').pop()!
    calls.push(fn)
    const body = fn === 'username_available' ? JSON.parse(r.request().postData() ?? '{}').u !== 'dia' : null
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  })
  await page.goto('/')
  await page.getByRole('tab', { name: 'Rumah' }).click()
  await page.getByRole('button', { name: 'Ganti username' }).click()
  const input = page.getByLabel('Username baru')
  await input.fill('dia')
  await expect(page.getByText('Username sudah dipakai orang lain.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Simpan', exact: true }).last()).toBeDisabled()
  await input.fill('Goler!')
  await expect(input).toHaveValue('goler')
  await expect(page.getByText('Username tersedia.')).toBeVisible()
  await page.getByRole('button', { name: 'Simpan', exact: true }).last().click()
  await page.getByRole('dialog', { name: 'Ganti username?' }).getByRole('button', { name: 'Ya, ganti' }).click()
  await expect.poll(() => calls).toContain('change_username')
})

test('partner yang sudah pernah ganti username tidak melihat tombol ganti', async ({ page }) => {
  await mock(page, PARTNER)
  await page.goto('/')
  await page.getByRole('tab', { name: 'Rumah' }).click()
  await expect(page.getByText(/Sudah pernah diganti/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ganti username' })).toHaveCount(0)
})

test('foto bukti: dikecilkan, diunggah ke folder rumah, lalu mark_done membawa path', async ({ page }) => {
  const calls = await mock(page, OWNER)
  let body = ''
  page.on('request', (r) => { if (r.url().includes('/rpc/mark_done')) body = r.postData() ?? '' })
  await page.goto('/')
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64')
  await openCard(page, 'Menyapu')
  await page.locator('input[type=file]').first().setInputFiles({ name: 'bukti.png', mimeType: 'image/png', buffer: png })
  await expect(page.getByAltText('Foto bukti Menyapu')).toBeVisible()
  await page.getByRole('button', { name: 'Geser kalau sudah selesai' }).focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => calls.find((c) => c.startsWith('upload:'))).toMatch(/^upload:h\/c1\/.+\.jpg$/)
  await expect.poll(() => body).toContain('"proof":"h/c1/')
})

test('lewati giliran: alasan wajib, permintaan terkirim', async ({ page }) => {
  const calls = await mock(page, OWNER)
  await page.goto('/')
  await openCard(page, 'Menyapu')
  await page.getByRole('button', { name: /Minta lewati giliran/ }).click()
  const dlg = page.getByRole('dialog', { name: 'Lewati giliran?' })
  await expect(dlg.getByRole('button', { name: 'Kirim permintaan' })).toBeDisabled()
  await dlg.getByLabel('Alasan').fill('lagi sakit')
  await dlg.getByRole('button', { name: 'Kirim permintaan' }).click()
  await expect.poll(() => calls).toContain('request_skip')
})

test('partner: setujui lewati giliran dan lihat foto bukti di Konfirmasi', async ({ page }) => {
  const ch = [
    { id: 's1', name: 'Buang sampah', turn_user: OWNER, status: 'skip_requested', proof_path: null, skip_reason: 'keluar kota' },
    { id: 'a1', name: 'Menyapu', turn_user: OWNER, status: 'awaiting', proof_path: 'h/a1/x.jpg', skip_reason: null },
  ]
  const calls = await mock(page, PARTNER, members, ch)
  await page.goto('/')
  await page.getByRole('tab', { name: /Konfirmasi/ }).click()
  await expect(page.getByText(/keluar kota/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Lihat Foto bukti Menyapu lebih besar' })).toBeVisible()
  await expect.poll(() => page.locator('.proof img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true)
  await page.getByRole('button', { name: 'Geser untuk setuju' }).focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => calls).toContain('approve_skip')
})

test('ringkasan mingguan: hitung per orang, lewati tidak dihitung sebagai kerja', async ({ page }) => {
  const now = new Date().toISOString()
  const old = new Date(Date.now() - 8 * 86400000).toISOString()
  const L = (id: string, by: string, at: string, kind = 'done') => ({ id, chore_name: 'Menyapu', done_by: by, confirmed_by: by === OWNER ? PARTNER : OWNER, created_at: at, kind, proof_path: null, note: kind === 'skip' ? 'sakit' : null })
  await mock(page, OWNER, members, chores, [L('1', OWNER, now), L('2', OWNER, now), L('3', PARTNER, now, 'skip'), L('4', PARTNER, old)])
  await page.goto('/')
  await page.getByRole('tab', { name: 'Riwayat' }).click()
  const wk = page.locator('.weekly')
  await expect(wk.locator('.wk-person').first()).toContainText('2 tugas')
  await expect(wk.locator('.wk-person').nth(1)).toContainText('0 tugas')
  await expect(wk).toContainText('1 giliran dilewati')
  await expect(page.getByText('Dilewati', { exact: true })).toBeVisible()
})

test('foto bukti gagal dimuat: tampil pesan, bukan gambar rusak', async ({ page }) => {
  const ch = [{ id: 'a1', name: 'Menyapu', turn_user: OWNER, status: 'awaiting', proof_path: 'h/a1/x.jpg', skip_reason: null }]
  await mock(page, PARTNER, members, ch)
  await page.route('**/storage/v1/object/sign/proofs/x.jpg*', (r) => r.fulfill({ status: 404, body: '' }))
  await page.goto('/')
  await page.getByRole('tab', { name: /Konfirmasi/ }).click()
  await expect(page.getByText('Foto bukti tidak bisa dimuat.')).toBeVisible()
})

test('video demo: tidak autoplay dan tampil kontrol kalau pengguna minta animasi dikurangi', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  const v = page.locator('video.phone-screen')
  await expect.poll(() => v.evaluate((e: HTMLVideoElement) => e.controls)).toBe(true)
  expect(await v.evaluate((e: HTMLVideoElement) => e.paused)).toBe(true)
})

test('tugas basi: banner, label hari, naik ke atas', async ({ page }) => {
  const old = new Date(Date.now() - 4 * 86400000).toISOString()
  const ch = [
    { id: 'c1', name: 'Menyapu', turn_user: PARTNER, status: 'todo', ...C },
    { id: 'c2', name: 'Buang sampah', turn_user: PARTNER, status: 'todo', ...C, status_since: old },
  ]
  await mock(page, OWNER, members, ch)
  await page.goto('/')
  await expect(page.getByRole('status').filter({ hasText: /1 tugas tertahan 3 hari/ })).toBeVisible()
  await expect(page.getByText('Belum dikerjakan 4 hari')).toBeVisible()
  await expect(page.locator('details.chore h3').first()).toHaveText('Buang sampah')
})

test('catatan: tulis, lihat jumlah, hapus milik sendiri saja', async ({ page }) => {
  const cm = [
    { id: 'n1', chore_id: 'c1', author: PARTNER, body: 'sabunnya habis', created_at: new Date().toISOString() },
    { id: 'n2', chore_id: 'c1', author: OWNER, body: 'oke nanti beli', created_at: new Date().toISOString() },
  ]
  const calls = await mock(page, OWNER, members, chores, [], cm)
  await page.goto('/')
  await expect(page.getByLabel('2 catatan')).toBeVisible()
  await openCard(page, 'Menyapu')
  await expect(page.getByText('sabunnya habis')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Hapus catatan' })).toHaveCount(1)
  const card = page.locator('details.chore[open]')
  await card.getByLabel('Tulis catatan').fill('jangan lupa lap meja')
  await card.getByRole('button', { name: 'Kirim', exact: true }).click()
  await expect.poll(() => calls).toContain('add_comment')
  await page.getByRole('button', { name: 'Hapus catatan' }).click()
  await expect.poll(() => calls).toContain('delete_comment')
})

test('kembalikan tugas dengan alasan: reject_done lalu alasan jadi catatan', async ({ page }) => {
  const ch = [{ id: 'a1', name: 'Cuci piring', turn_user: OWNER, status: 'awaiting', ...C }]
  const calls = await mock(page, PARTNER, members, ch)
  await page.goto('/')
  await page.getByRole('tab', { name: /Konfirmasi/ }).click()
  await page.getByRole('button', { name: 'Belum selesai, kembalikan' }).click()
  const dlg = page.getByRole('dialog', { name: 'Kembalikan tugas?' })
  await dlg.getByLabel('Alasan (opsional)').fill('masih berminyak')
  await dlg.getByRole('button', { name: 'Kembalikan', exact: true }).click()
  await expect.poll(() => calls).toEqual(expect.arrayContaining(['reject_done', 'add_comment']))
})

test('bahasa EN dan mode gelap dari landing, tersimpan setelah reload', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Ganti bahasa ke English' }).click()
  await expect(page.getByRole('link', { name: 'Start together' }).first()).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.getByRole('button', { name: 'Use dark mode' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)
  expect(bg).toBe('rgb(18, 23, 21)')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Fair turns for house chores, no arguments.')
  await page.goto('/masuk')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
})

test('tab Rumah: pilih English, pesan error database ikut diterjemahkan', async ({ page }) => {
  await mock(page, OWNER)
  await page.goto('/')
  await page.getByRole('tab', { name: 'Rumah' }).click()
  await page.getByRole('radio', { name: 'English' }).click()
  await expect(page.getByRole('tab', { name: 'Tasks' })).toBeVisible()
  await page.unroute('**/rest/v1/rpc/*')
  await page.route('**/rest/v1/rpc/*', (r) => r.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ message: 'Bukan giliran kamu' }) }))
  await page.getByRole('tab', { name: 'Tasks' }).click()
  await openCard(page, 'Menyapu')
  await page.getByRole('button', { name: 'Slide when done' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toHaveText("It's not your turn")
})
