import type { ReactNode } from 'react'
import Logo from './Logo'
import PrefsToggle from './PrefsToggle'

// Satu pola untuk masuk, daftar, lupa, reset: kolom tengah, logo, satu kartu, tautan kecil di bawah.
export default function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <main className="auth">
      <div className="auth-col">
        <div className="auth-logo"><Logo size={48} /></div>
        <div className="card auth-card">
          <div className="auth-head">
            <h1>{title}</h1>
            {subtitle && <p className="muted">{subtitle}</p>}
          </div>
          {children}
        </div>
        {footer && <div className="auth-foot">{footer}</div>}
        <div className="auth-prefs"><PrefsToggle /></div>
      </div>
    </main>
  )
}
