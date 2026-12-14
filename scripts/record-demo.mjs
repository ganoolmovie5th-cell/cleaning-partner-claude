// Rekam video demo untuk landing: node scripts/record-demo.mjs (butuh `npm run preview -- --port 4399` jalan).
import { chromium } from '@playwright/test'
import { readFileSync, renameSync, mkdirSync, rmSync } from 'node:fs'

const BASE = 'http://localhost:4399'
const ME = '11111111-1111-1111-1111-111111111111', DIA = '22222222-2222-2222-2222-222222222222'
const day = (d) => new Date(Date.now() - d * 86400000).toISOString()
const st = {
  house: { id: 'h', name: 'Rumah Kita', invite_code: 'k7f2a9qd' },
  members: [
    { user_id: ME, display_name: 'Raka', username: 'raka', role: 'owner', gender: 'cowok', username_changed: false },
    { user_id: DIA, display_name: 'Nadia', username: 'nadia', role: 'member', gender: 'cewek', username_changed: false },
  ],
  chores: [
    { id: 'c1', name: 'Menyapu', turn_user: ME, status: 'todo', proof_path: null, skip_reason: null, pending_turn: null, status_since: new Date().toISOString() },
    { id: 'c3', name: 'Buang sampah', turn_user: DIA, status: 'awaiting', proof_path: 'h/c3/demo.jpg', skip_reason: null, pending_turn: null, status_since: new Date().toISOString() },
    { id: 'c2', name: 'Cuci piring', turn_user: DIA, status: 'todo', proof_path: null, skip_reason: null, pending_turn: null, status_since: new Date().toISOString() },
    { id: 'c4', name: 'Beli galon', turn_user: ME, status: 'todo', proof_path: null, skip_reason: null, pending_turn: null, status_since: new Date().toISOString() },
  ],
  logs: [
    { id: 'l1', chore_name: 'Cuci piring', done_by: ME, confirmed_by: DIA, created_at: day(0.2), kind: 'done', proof_path: null, note: null },
    { id: 'l2', chore_name: 'Lipat baju', done_by: DIA, confirmed_by: ME, created_at: day(0.5), kind: 'done', proof_path: null, note: null },
    { id: 'l3', chore_name: 'Laundry', done_by: DIA, confirmed_by: ME, created_at: day(1), kind: 'done', proof_path: null, note: null },
  ],
}
const rpc = {
  mark_done: ({ c_id }) => { const c = st.chores.find((x) => x.id === c_id); c.status = 'awaiting' },
  confirm_done: ({ c_id }) => {
    const c = st.chores.find((x) => x.id === c_id)
    st.logs.unshift({ id: 'n' + Date.now(), chore_name: c.name, done_by: c.turn_user, confirmed_by: ME, created_at: new Date().toISOString(), kind: 'done', proof_path: c.proof_path, note: null })
    Object.assign(c, { turn_user: ME, status: 'todo', proof_path: null })
  },
}

mkdirSync('/tmp/demo-video', { recursive: true })
const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, recordVideo: { dir: '/tmp/demo-video', size: { width: 390, height: 844 } } })
const page = await ctx.newPage()
await page.addInitScript((me) => {
  localStorage.setItem('sb-localhost-auth-token', JSON.stringify({ access_token: 'x.y.z', refresh_token: 'r', token_type: 'bearer', expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, user: { id: me, aud: 'authenticated', email: 'raka@contoh.id' } }))
  addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style')
    s.textContent = `#demo-cap{position:fixed;left:16px;right:16px;bottom:24px;z-index:99;padding:14px 18px;border-radius:18px;background:#1E2422;color:#FAF6EF;font:700 17px/1.35 Nunito,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.18);transition:opacity .3s,transform .3s}
#demo-cap.hide{opacity:0;transform:translateY(10px)}#demo-cap b{color:#F2B48F;margin-right:6px}
#demo-cur{position:fixed;z-index:100;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(30,36,34,.28);border:2px solid #fff;pointer-events:none;transition:transform .15s}#demo-cur.down{transform:scale(.75);background:rgba(180,73,31,.45)}`
    document.head.append(s)
    const cap = Object.assign(document.createElement('div'), { id: 'demo-cap', className: 'hide' })
    const cur = Object.assign(document.createElement('div'), { id: 'demo-cur' })
    document.body.append(cap, cur)
    addEventListener('mousemove', (e) => { cur.style.left = e.clientX + 'px'; cur.style.top = e.clientY + 'px' }, true)
    addEventListener('mousedown', () => cur.classList.add('down'), true)
    addEventListener('mouseup', () => cur.classList.remove('down'), true)
  })
}, ME)
const json = (b) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(b) })
await page.route('**/rest/v1/households*', (r) => r.fulfill(json(st.house)))
await page.route('**/rest/v1/members*', (r) => r.fulfill(json(st.members)))
await page.route('**/rest/v1/chores*', (r) => r.fulfill(json(st.chores)))
await page.route('**/rest/v1/logs*', (r) => r.fulfill(json(st.logs)))
await page.route('**/rest/v1/comments*', (r) => r.fulfill(json([])))
await page.route('**/rest/v1/rpc/*', (r) => { const fn = new URL(r.request().url()).pathname.split('/').pop(); rpc[fn]?.(JSON.parse(r.request().postData() || '{}')); r.fulfill(json(null)) })
await page.route('**/storage/v1/object/sign/**', (r) => r.request().method() === 'POST'
  ? r.fulfill(json({ signedURL: '/object/sign/proofs/demo.jpg?token=t' }))
  : r.fulfill({ status: 200, contentType: 'image/jpeg', body: readFileSync('scripts/demo-proof.jpg') }))
await page.route('**/_vercel/**', (r) => r.fulfill({ status: 204, body: '' }))

const wait = (ms) => page.waitForTimeout(ms)
const cap = (n, t) => page.evaluate(([n, t]) => { const c = document.getElementById('demo-cap'); c.innerHTML = `<b>${n}</b>${t}`; c.classList.remove('hide') }, [n, t])
const hideCap = () => page.evaluate(() => document.getElementById('demo-cap').classList.add('hide'))
const center = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2] }
const moveTo = async (loc) => { const [x, y] = await center(loc); await page.mouse.move(x, y, { steps: 18 }); return [x, y] }
const click = async (loc) => { await moveTo(loc); await wait(250); await page.mouse.down(); await wait(90); await page.mouse.up() }
const drag = async (thumb) => {
  const [x, y] = await moveTo(thumb)
  const track = await thumb.locator('xpath=..').boundingBox()
  await wait(300); await page.mouse.down()
  await page.mouse.move(track.x + track.width - 20, y, { steps: 40 })
  await wait(150); await page.mouse.up()
}

await page.mouse.move(195, 600)
await page.goto(BASE + '/')
await page.getByRole('heading', { name: 'Menyapu' }).waitFor()
await wait(700)
await cap('1', 'Tiap tugas punya giliran sendiri. Kartu hijau = giliran kamu.')
await wait(2600)
await cap('2', 'Buka tugasnya, lalu geser kalau sudah selesai.')
await click(page.locator('details.chore summary').first())
await wait(900)
await drag(page.getByRole('button', { name: 'Geser kalau sudah selesai' }).first())
await wait(1300)
await cap('3', 'Tugas pindah ke menu Konfirmasi partner. Tinggal tunggu dia cek.')
await wait(2600)
await cap('4', 'Giliran partner selesai? Cek foto buktinya di Konfirmasi.')
await click(page.getByRole('tab', { name: /Konfirmasi/ }))
await page.locator('.proof img').waitFor()
await wait(2200)
await cap('5', 'Sudah benar? Geser konfirmasi. Giliran berikutnya jadi milikmu.')
await wait(900)
await drag(page.getByRole('button', { name: 'Geser untuk konfirmasi' }))
await wait(1500)
await cap('6', 'Riwayat dan hitungan adil tercatat otomatis.')
await click(page.getByRole('tab', { name: 'Riwayat' }))
await wait(1600)
await page.mouse.wheel(0, 420); await wait(1300)
await page.mouse.wheel(0, -420); await wait(800)
await cap('7', 'Nggak bisa ngerjain? Minta lewati giliran ke partner.')
await click(page.getByRole('tab', { name: 'Tugas' }))
await wait(700)
await click(page.locator('details.chore summary').filter({ hasText: 'Beli galon' }))
await wait(600)
await click(page.getByRole('button', { name: /Minta lewati giliran/ }).first())
await wait(600)
await page.getByLabel('Alasan').pressSequentially('lagi keluar kota', { delay: 70 })
await wait(1800)
await hideCap()
await page.keyboard.press('Escape')
await wait(900)

const video = page.video()
await ctx.close(); await browser.close()
renameSync(await video.path(), '/tmp/demo-video/raw.webm')
console.log('ok /tmp/demo-video/raw.webm')
