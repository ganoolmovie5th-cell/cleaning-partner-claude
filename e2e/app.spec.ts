import { expect, Page, test } from '@playwright/test'

const OWNER = '11111111-1111-1111-1111-111111111111'
const PARTNER = '22222222-2222-2222-2222-222222222222'
const members = [
  { user_id: OWNER, display_name: 'Aku', username: 'aku', role: 'owner' },
  { user_id: PARTNER, display_name: 'Dia', username: 'dia', role: 'member' },
]
const chores = [
  { id: 'c1', name: 'Menyapu', turn_user: OWNER, status: 'todo' },
  { id: 'c2', name: 'Cuci piring', turn_user: PARTNER, status: 'todo' },
  { id: 'c3', name: 'Lipat baju', turn_user: PARTNER, status: 'proposed' },
]
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

async function mock(page: Page, me: string) {
  await page.addInitScript(([id]) => {
    localStorage.setItem('sb-localhost-auth-token', JSON.stringify({
      access_token: 'x.y.z', refresh_token: 'r', token_type: 'bearer', expires_in: 86400,
      expires_at: Math.floor(Date.now() / 1000) + 86400, user: { id, aud: 'authenticated', email: 'a@b.c' },
    }))
  }, [me])
  const calls: string[] = []
  const json = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  await page.route('**/rest/v1/households*', (r) => r.fulfill(json({ id: 'h', name: 'Rumah Kita', invite_code: 'abc12345' })))
  await page.route('**/rest/v1/members*', (r) => r.fulfill(json(members)))
  await page.route('**/rest/v1/chores*', (r) => r.fulfill(json(chores)))
  await page.route('**/rest/v1/logs*', (r) => r.fulfill(json([])))
  await page.route('**/rest/v1/rpc/*', (r) => { calls.push(new URL(r.request().url()).pathname.split('/').pop()!); r.fulfill(json(null)) })
  return calls
}

test('landing: CTA terlihat, hanya satu jalur masuk, tanpa scroll horizontal', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const cta = page.getByRole('link', { name: 'Mulai berdua' })
  await expect(cta).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Sudah punya akun' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Gantian, ke beranda' })).toBeVisible()
  expect(await noOverflow(page)).toBe(true)
  await cta.click()
  await expect(page).toHaveURL(/\/masuk\?daftar=1/)
  await expect(page.getByRole('heading', { name: 'Buat akun' })).toBeVisible()
  expect(errors).toEqual([])
})

test('daftar: aturan kata sandi, konfirmasi, tampil/sembunyi', async ({ page }) => {
  await page.goto('/masuk?daftar=1')
  await expect(page.getByRole('button', { name: 'Lanjutkan dengan Google' })).toBeVisible()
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
  await expect(page.getByRole('button', { name: 'Lupa kata sandi?' })).toBeVisible()
})

test('404 dan privasi', async ({ page }) => {
  await page.goto('/tidak-ada')
  await expect(page.getByRole('heading', { name: 'Halaman tidak ada.' })).toBeVisible()
  await page.getByRole('link', { name: 'Kembali ke beranda' }).click()
  await page.getByRole('link', { name: 'Kebijakan privasi' }).click()
  await expect(page).toHaveURL(/\/privasi/)
  await expect(page).toHaveTitle(/privasi/i)
})

test('pemilik: geser selesai, form tambah berubah + jadi -, bisa ubah/hapus', async ({ page }) => {
  const calls = await mock(page, OWNER)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Menyapu' })).toBeVisible()
  await expect(page.getByText('Menunggu Dia menerima')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ubah' }).first()).toBeVisible()
  expect(await noOverflow(page)).toBe(true)
  const summary = page.getByText('Tambah tugas').first()
  await expect(page.locator('details.add')).not.toHaveAttribute('open', '')
  await summary.click()
  await expect(page.locator('details.add')).toHaveAttribute('open', '')
  await page.getByRole('button', { name: 'Geser kalau sudah selesai' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Selesai', { exact: true })).toBeVisible()
  await expect.poll(() => calls).toContain('mark_done')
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
