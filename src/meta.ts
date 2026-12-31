import { useEffect } from 'react'
import { usePrefs } from './i18n'

// Production origin. Canonical must not follow preview deploy hosts.
const SITE_URL = 'https://www.gantian.web.id'

export function useMeta(rawTitle: string, rawDescription: string, noindex = false) {
  const { t } = usePrefs()
  const title = t(rawTitle), description = t(rawDescription)
  useEffect(() => {
    document.title = title
    const set = (sel: string, attr: string, val: string) => document.head.querySelector(sel)?.setAttribute(attr, val)
    set('meta[name="description"]', 'content', description)
    set('meta[property="og:title"]', 'content', title)
    set('meta[property="og:description"]', 'content', description)
    set('meta[name="robots"]', 'content', noindex ? 'noindex' : 'index,follow')
    // One canonical per route (index.html ships the home URL, which would mark every page as a duplicate of /).
    if (!noindex) {
      const path = window.location.pathname.replace(/\/+$/, '')
      set('link[rel="canonical"]', 'href', SITE_URL + (path || '/'))
    }
  }, [title, description, noindex])
}
