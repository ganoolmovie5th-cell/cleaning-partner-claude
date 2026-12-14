import { useId, useState } from 'react'
import { Icon } from './Icon'
import { passwordRules } from './password'
import { usePrefs } from './i18n'

export function PasswordField({ label, value, onChange, autoComplete }: { label: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const { t } = usePrefs()
  const id = useId()
  const [show, setShow] = useState(false)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="pw">
        <input id={id} type={show ? 'text' : 'password'} required autoComplete={autoComplete} value={value} onChange={(e) => onChange(e.target.value)} />
        <button type="button" className="pw-toggle" aria-label={show ? t('Sembunyikan kata sandi') : t('Tampilkan kata sandi')} aria-pressed={show} onClick={() => setShow(!show)}>
          <Icon name={show ? 'eyeoff' : 'eye'} />
        </button>
      </div>
    </div>
  )
}

export function PasswordRules({ value }: { value: string }) {
  const { t } = usePrefs()
  return (
    <ul className="rules" aria-label={t('Syarat kata sandi')}>
      {passwordRules.map((r) => {
        const ok = r.ok(value)
        return <li key={r.id} className={ok ? 'ok' : ''}><Icon name={ok ? 'check' : 'circle'} size={16} />{t(r.label)}{ok ? t(' (terpenuhi)') : ''}</li>
      })}
    </ul>
  )
}
