import { useEffect, useState } from 'react'
import { Link, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Privacy from './pages/Privacy'
import NotFound from './pages/NotFound'
import Home from './pages/Home'
import Reset from './pages/Reset'
import Forgot from './pages/Forgot'
import { usePrefs } from './i18n'

export function Footer({ wide = false }: { wide?: boolean }) {
  const { t } = usePrefs()
  return (
    <footer className={`footer caption ${wide ? 'lp-wrap lp-footer' : ''}`}>
      <Link to="/privasi">{t('Kebijakan privasi')}</Link>
    </footer>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <div className="page" aria-busy="true"><div className="skeleton" /><div className="skeleton" /></div>

  return (
    <Routes>
      <Route path="/" element={session ? <Home session={session} /> : <Landing />} />
      <Route path="/masuk" element={<Login session={session} />} />
      <Route path="/lupa" element={<Forgot />} />
      <Route path="/reset" element={<Reset session={session} />} />
      <Route path="/privasi" element={<Privacy />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
