import { expect, test } from '@playwright/test'

const ME = '11111111-1111-1111-1111-111111111111'
const PARTNER = '22222222-2222-2222-2222-222222222222'

test('landing: CTA terlihat dan menuju daftar, tanpa scroll horizontal', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  const cta = page.getByRole('link', { name: 'Mulai berdua' })
  await expect(cta).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await cta.click()
  await expect(page).toHaveURL(/\/masuk\?daftar=1/)
  await expect(page.getByRole('heading', { name: 'Buat akun' })).toBeVisible()
  expect(errors).toEqual([])
})

test('404 dan privasi', async ({ page }) => {
  await page.goto('/tidak-ada')
  await expect(page.getByRole('heading', { name: 'Halaman tidak ada.' })).toBeVisible()
  await page.getByRole('link', { name: 'Kembali ke beranda' }).click()
  await page.getByRole('link', { name: 'Kebijakan privasi' }).click()
  await expect(page).toHaveURL(/\/privasi/)
  await expect(page).toHaveTitle(/privasi/i)
})

test('dashboard: geser selesai memanggil mark_done (backend dimock)', async ({ page }) => {
  await page.addInitScript(([me]) => {
    const exp = Math.floor(Date.now() / 1000) + 86400
    localStorage.setItem('sb-localhost-auth-token', JSON.stringify({
      access_token: 'x.y.z', refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: exp,
      user: { id: me, aud: 'authenticated', email: 'a@b.c' },
    }))
  }, [ME])
  const calls: string[] = []
  const json = (body: unknown) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
  await page.route('**/rest/v1/households*', (r) => r.fulfill(json({ id: 'h', name: 'Rumah Kita', invite_code: 'abc12345' })))
  await page.route('**/rest/v1/members*', (r) => r.fulfill(json([{ user_id: ME, display_name: 'Aku' }, { user_id: PARTNER, display_name: 'Dia' }])))
  await page.route('**/rest/v1/chores*', (r) => r.fulfill(json([{ id: 'c1', name: 'Menyapu', turn_user: ME, status: 'todo' }, { id: 'c2', name: 'Cuci piring', turn_user: PARTNER, status: 'todo' }])))
  await page.route('**/rest/v1/logs*', (r) => r.fulfill(json([])))
  await page.route('**/rest/v1/rpc/*', (r) => { calls.push(new URL(r.request().url()).pathname); r.fulfill(json(null)) })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Menyapu' })).toBeVisible()
  await expect(page.getByText('Giliran Dia')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Geser kalau sudah selesai' }).focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => calls).toContain('/rest/v1/rpc/mark_done')
})

test('screenshot landing', async ({ page }, info) => {
  await page.goto('/')
  await page.screenshot({ path: `test-results/landing-${info.project.name}.png`, fullPage: true })
})
