import type { Chore } from './types'
import { k } from './i18n'

// Tugas dianggap basi kalau statusnya tidak berubah selama 3 hari atau lebih.
export const STALE_DAYS = 3
const WAITING: Chore['status'][] = ['todo', 'awaiting', 'skip_requested', 'proposed']

export const daysSince = (c: Chore, now = Date.now()) => Math.floor((now - new Date(c.status_since).getTime()) / 86400000)
export const isStale = (c: Chore, now = Date.now()) => WAITING.includes(c.status) && daysSince(c, now) >= STALE_DAYS

export const staleKey: Record<string, string> = {
  todo: k('Belum dikerjakan {n} hari'),
  awaiting: k('Belum dikonfirmasi {n} hari'),
  skip_requested: k('Permintaan lewati belum dijawab {n} hari'),
  proposed: k('Belum diterima {n} hari'),
}
