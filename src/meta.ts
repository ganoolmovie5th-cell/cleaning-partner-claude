import { useEffect } from 'react'

export function useMeta(title: string, description: string, noindex = false) {
  useEffect(() => {
    document.title = title
    const set = (sel: string, attr: string, val: string) => document.head.querySelector(sel)?.setAttribute(attr, val)
    set('meta[name="description"]', 'content', description)
    set('meta[property="og:title"]', 'content', title)
    set('meta[property="og:description"]', 'content', description)
    set('meta[name="robots"]', 'content', noindex ? 'noindex' : 'index,follow')
  }, [title, description, noindex])
}
