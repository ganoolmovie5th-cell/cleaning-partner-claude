import { k } from './i18n'

export const passwordRules = [
  { id: 'len', label: k('Minimal 12 karakter'), ok: (p: string) => p.length >= 12 },
  { id: 'low', label: k('Huruf kecil'), ok: (p: string) => /[a-z]/.test(p) },
  { id: 'up', label: k('Huruf besar'), ok: (p: string) => /[A-Z]/.test(p) },
  { id: 'num', label: k('Angka'), ok: (p: string) => /\d/.test(p) },
  { id: 'sym', label: k('Karakter spesial (contoh: ! @ # $)'), ok: (p: string) => /[^A-Za-z0-9]/.test(p) },
]
export const passwordOk = (p: string) => passwordRules.every((r) => r.ok(p))
