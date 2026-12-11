export const passwordRules = [
  { id: 'len', label: 'Minimal 12 karakter', ok: (p: string) => p.length >= 12 },
  { id: 'low', label: 'Huruf kecil', ok: (p: string) => /[a-z]/.test(p) },
  { id: 'up', label: 'Huruf besar', ok: (p: string) => /[A-Z]/.test(p) },
  { id: 'num', label: 'Angka', ok: (p: string) => /\d/.test(p) },
  { id: 'sym', label: 'Karakter spesial (contoh: ! @ # $)', ok: (p: string) => /[^A-Za-z0-9]/.test(p) },
]
export const passwordOk = (p: string) => passwordRules.every((r) => r.ok(p))
