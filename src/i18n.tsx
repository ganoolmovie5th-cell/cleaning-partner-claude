import { createContext, Fragment, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { en } from './en'

export type Lang = 'id' | 'en'
export type Theme = 'light' | 'dark'
type Vars = Record<string, string | number>
type NodeVars = Record<string, ReactNode>

// Kunci = teks Indonesia. Bahasa Inggris diambil dari kamus; kalau belum ada, teks Indonesia yang tampil.
const pick = (lang: Lang, key: string) => (lang === 'en' ? en[key] ?? key : key)
export const k = (key: string) => key // tandai kunci statis supaya ikut dicek scripts/check-i18n.mjs

function translate(lang: Lang, key: string, vars?: Vars) {
  return pick(lang, key).replace(/\{(\w+)\}/g, (_, v) => String(vars?.[v] ?? `{${v}}`))
}
function translateNodes(lang: Lang, key: string, vars: NodeVars) {
  return pick(lang, key).split(/(\{\w+\})/).map((part, i) => {
    const m = part.match(/^\{(\w+)\}$/)
    return <Fragment key={i}>{m ? vars[m[1]] : part}</Fragment>
  })
}

const read = <T extends string>(key: string, ok: T[], fallback: T): T => {
  try { const v = localStorage.getItem(key) as T; return ok.includes(v) ? v : fallback } catch { return fallback }
}

type Prefs = {
  lang: Lang; theme: Theme; locale: string
  setLang: (l: Lang) => void; setTheme: (t: Theme) => void
  t: (key: string, vars?: Vars) => string
  tn: (key: string, vars: NodeVars) => ReactNode
}
const Ctx = createContext<Prefs | null>(null)

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => read('gantian-lang', ['id', 'en'], 'id'))
  const [theme, setThemeState] = useState<Theme>(() => read('gantian-theme', ['light', 'dark'], 'light'))

  useEffect(() => { document.documentElement.lang = lang }, [lang])
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])

  const setLang = useCallback((l: Lang) => { setLangState(l); try { localStorage.setItem('gantian-lang', l) } catch { /* mode privat */ } }, [])
  const setTheme = useCallback((t: Theme) => { setThemeState(t); try { localStorage.setItem('gantian-theme', t) } catch { /* mode privat */ } }, [])

  const value = useMemo<Prefs>(() => ({
    lang, theme, setLang, setTheme,
    locale: lang === 'en' ? 'en-GB' : 'id-ID',
    t: (key, vars) => translate(lang, key, vars),
    tn: (key, vars) => translateNodes(lang, key, vars),
  }), [lang, theme, setLang, setTheme])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePrefs() {
  const p = useContext(Ctx)
  if (!p) throw new Error('PrefsProvider belum dipasang')
  return p
}
