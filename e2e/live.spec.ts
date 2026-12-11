import { Browser, expect, Page, test } from '@playwright/test'

// Alur lengkap di situs asli dengan 2 akun tes yang sudah satu rumah.
// A = pemilik rumah, B = partner. Jalankan: npm run test:live
const env = (k: string) => process.env[k] ?? ''
const A = { user: env('TEST_A_LOGIN'), pass: env('TEST_A_PASSWORD') }
const B = { user: env('TEST_B_LOGIN'), pass: env('TEST_B_PASSWORD') }
test.skip(!A.user || !B.user, 'Isi .env.test.local dulu')

async function login(browser: Browser, acc: { user: string; pass: string }) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } })
  const page = await ctx.newPage()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('dialog', (d) => { errors.push('native dialog: ' + d.message()); d.dismiss() })
  await page.goto('/masuk')
  await page.getByLabel('Email atau username').fill(acc.user)
  await page.getByLabel('Kata sandi', { exact: true }).fill(acc.pass)
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
  await expect(page.getByRole('tablist', { name: undefined }).first()).toBeVisible({ timeout: 15000 })
  await expect(page.getByRole('alert')).toHaveCount(0)
  return { page, errors }
}
const tab = (p: Page, n: RegExp | string) => p.getByRole('tab', { name: n }).click()
const card = (p: Page, name: string) => p.locator('.card').filter({ has: p.getByRole('heading', { name, exact: true }) })
const slide = async (p: Page, label: string) => { await p.getByRole('button', { name: label }).first().focus(); await p.keyboard.press('Enter') }
const refresh = async (p: Page) => { await p.reload(); await expect(p.getByRole('tablist').first()).toBeVisible() }

test('alur lengkap: tambah, terima, foto bukti, konfirmasi, lewati, ringkasan, hapus', async ({ browser }) => {
  const a = await login(browser, A)
  const b = await login(browser, B)
  const chore = `E2E ${Date.now().toString(36)}`

  // A menambah tugas, giliran pertama A.
  await a.page.locator('details.add summary').click()
  await a.page.getByLabel('Nama tugas').fill(chore)
  await a.page.getByRole('button', { name: 'Simpan tugas' }).click()
  await expect(card(a.page, chore)).toContainText('menerima')

  // B menerima.
  await refresh(b.page); await tab(b.page, /Konfirmasi/)
  await card(b.page, chore).getByRole('button', { name: 'Geser untuk menerima' }).focus(); await b.page.keyboard.press('Enter')
  await refresh(a.page)
  await expect(card(a.page, chore)).toContainText('Giliran kamu')

  // A selesai dengan foto bukti.
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64')
  await card(a.page, chore).locator('input[type=file]').setInputFiles({ name: 'bukti.png', mimeType: 'image/png', buffer: png })
  await card(a.page, chore).getByRole('button', { name: 'Geser kalau sudah selesai' }).focus(); await a.page.keyboard.press('Enter')
  await expect(card(a.page, chore)).toContainText('Menunggu konfirmasi', { timeout: 15000 })

  // B melihat foto dan mengonfirmasi. Giliran pindah ke B.
  await refresh(b.page); await tab(b.page, /Konfirmasi/)
  const bc = card(b.page, chore)
  await expect(bc.locator('.proof img')).toBeVisible({ timeout: 15000 })
  expect(await bc.locator('.proof img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true)
  await bc.getByRole('button', { name: 'Geser untuk konfirmasi' }).focus(); await b.page.keyboard.press('Enter')
  await tab(b.page, 'Tugas')
  await expect(card(b.page, chore)).toContainText('Giliran kamu', { timeout: 15000 })

  // B minta lewati, A setuju. Giliran pindah ke A.
  await card(b.page, chore).getByRole('button', { name: /Minta lewati giliran/ }).click()
  await b.page.getByRole('dialog', { name: 'Lewati giliran?' }).getByLabel('Alasan').fill('tes otomatis')
  await b.page.getByRole('button', { name: 'Kirim permintaan' }).click()
  await expect(card(b.page, chore)).toContainText('Minta dilewati')
  await refresh(a.page); await tab(a.page, /Konfirmasi/)
  await card(a.page, chore).getByRole('button', { name: 'Geser untuk setuju' }).focus(); await a.page.keyboard.press('Enter')
  await tab(a.page, 'Tugas')
  await expect(card(a.page, chore)).toContainText('Giliran kamu', { timeout: 15000 })

  // Riwayat dan ringkasan.
  await tab(a.page, 'Riwayat')
  await expect(a.page.locator('.weekly')).toBeVisible()
  await expect(a.page.locator('.card', { hasText: chore }).filter({ hasText: 'Dilewati' })).toHaveCount(1)
  await expect(a.page.locator('.card', { hasText: chore }).filter({ has: a.page.locator('.proof') })).toHaveCount(1)

  // Bersihkan: A menghapus tugas lewat popup.
  await tab(a.page, 'Tugas')
  await card(a.page, chore).getByRole('button', { name: 'Hapus' }).click()
  await a.page.getByRole('dialog', { name: 'Hapus tugas?' }).getByRole('button', { name: 'Ya, hapus' }).click()
  await expect(card(a.page, chore)).toHaveCount(0)

  expect(a.errors, 'error di browser A').toEqual([])
  expect(b.errors, 'error di browser B').toEqual([])
})

test('partner tidak bisa mengatur tugas dan nama rumah', async ({ browser }) => {
  const b = await login(browser, B)
  await expect(b.page.getByText('Tambah tugas')).toHaveCount(0)
  await expect(b.page.getByRole('button', { name: 'Ubah' })).toHaveCount(0)
  await tab(b.page, 'Rumah')
  await expect(b.page.getByLabel('Nama rumah')).toHaveCount(0)
})
