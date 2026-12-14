import { Link } from 'react-router-dom'
import { usePrefs } from './i18n'

export default function Logo({ size = 40 }: { size?: number }) {
  const { t } = usePrefs()
  return (
    <Link to="/" className="logo" aria-label={t('Gantian, ke beranda')}>
      <img src="/favicon.svg" width={size} height={size} alt="" />
    </Link>
  )
}
