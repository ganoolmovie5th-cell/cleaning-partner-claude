import type { Gender } from './types'
import { usePrefs } from './i18n'

export function Avatar({ gender, size = 28 }: { gender?: Gender | null; size?: number }) {
  const w = gender === 'cewek'
  return (
    <svg className="avatar" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <circle cx="20" cy="20" r="20" className={gender ? (w ? 'av-bg-w' : 'av-bg-m') : 'av-bg-n'} />
      {w && <path className="av-hair" d="M8.5 26C7 14 12 7.5 20 7.5S33 14 31.5 26c-.3 3-1.6 5-3.5 6V19H12v13c-1.900-1-3.200-3-3.500-6z" />}
      <ellipse className="av-skin" cx="20" cy="21.5" rx="7.5" ry="8.5" />
      <path className="av-hair" d={w ? 'M12 21c-.5-7 3-11.500 8-11.500S28.500 14 28 21c-1.500-3.500-3.500-5.500-6-6.500-3 2.500-7 3.500-10 6.500z' : 'M12.300 20c-.8-6.500 3-10.500 7.700-10.500s8.500 4 7.700 10.500c-1.500-3-3.800-4.500-7.700-4.500s-6.200 1.500-7.700 4.500z'} />
      <circle className="av-eye" cx="17" cy="22" r="1.100" />
      <circle className="av-eye" cx="23" cy="22" r="1.100" />
      <path className="av-mouth" d="M17.500 26c1.500 1.600 3.500 1.600 5 0" fill="none" strokeLinecap="round" />
    </svg>
  )
}

export function GenderPicker({ value, onChange, taken }: { value: Gender | null; onChange: (g: Gender) => void; taken?: Gender | null }) {
  const { t } = usePrefs()
  return (
    <div className="gender" role="radiogroup" aria-label={t('Karakter')}>
      {(['cowok', 'cewek'] as Gender[]).map((g) => (
        <button key={g} type="button" role="radio" aria-checked={value === g} disabled={taken === g} className="gender-opt" onClick={() => onChange(g)}>
          <Avatar gender={g} size={64} />
          <span className="gender-name">{g === 'cowok' ? t('Cowok') : t('Cewek')}</span>
          {taken === g && <span className="caption">{t('Dipilih partner')}</span>}
        </button>
      ))}
    </div>
  )
}
