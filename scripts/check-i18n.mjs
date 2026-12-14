// Pastikan setiap teks punya terjemahan EN. Jalan otomatis di `npm run build`.
// Sumber kunci: t('..'), tn('..'), k('..'), useMeta('..', '..') di src, dan pesan `raise exception` di schema.sql.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const files = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [] })
const unq = (s) => s.replace(/\\'/g, "'")
const keys = new Map()
const add = (key, where) => { if (!keys.has(key)) keys.set(key, where) }

for (const f of files('src')) {
  if (f.endsWith('en.ts')) continue
  const src = readFileSync(f, 'utf8')
  for (const m of src.matchAll(/\b(?:t|tn|k)\(\s*'((?:[^'\\]|\\.)*)'/g)) add(unq(m[1]), f)
  for (const m of src.matchAll(/useMeta\(\s*'((?:[^'\\]|\\.)*)',\s*'((?:[^'\\]|\\.)*)'/g)) { add(unq(m[1]), f); add(unq(m[2]), f) }
  for (const m of src.matchAll(/new Error\('((?:[^'\\]|\\.)*)'\)/g)) add(unq(m[1]), f)
  for (const m of src.matchAll(/\? '(Database belum diperbarui[^']*)'/g)) add(unq(m[1]), f)
}
for (const m of readFileSync('supabase/schema.sql', 'utf8').matchAll(/raise exception '((?:[^']|'')*)'/g)) add(m[1].replace(/''/g, "'"), 'schema.sql')

const { en } = await import('../src/en.ts').catch(async () => {
  // Node tanpa dukungan .ts: baca objek secara manual.
  const txt = readFileSync('src/en.ts', 'utf8')
  return { en: Function(`return ${txt.slice(txt.indexOf('{'))}`)() }
})
const missing = [...keys].filter(([key]) => !(key in en))
const unused = Object.keys(en).filter((key) => !keys.has(key))
const badVars = [...keys.keys()].filter((key) => key in en && [...key.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join() !== [...en[key].matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join())

if (process.argv.includes('--list')) for (const [key] of missing) console.log(JSON.stringify(key))
else {
  for (const [key, where] of missing) console.error(`EN belum ada: ${JSON.stringify(key)}  (${where})`)
  for (const key of badVars) console.error(`Placeholder beda: ${JSON.stringify(key)}`)
  if (unused.length) console.warn(`Tidak terpakai (${unused.length}): ${unused.slice(0, 5).map((u) => JSON.stringify(u)).join(', ')}${unused.length > 5 ? ', ...' : ''}`)
  console.log(`i18n: ${keys.size} kunci, ${missing.length} belum diterjemahkan`)
  if (missing.length || badVars.length) process.exit(1)
}
