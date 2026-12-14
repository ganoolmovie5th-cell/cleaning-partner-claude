import { Icon } from './Icon'
import { usePrefs } from './i18n'

// Tombol kecil bahasa + tema untuk header landing dan halaman masuk.
export default function PrefsToggle() {
  const { lang, setLang, theme, setTheme, t } = usePrefs()
  return (
    <div className="prefs">
      <button type="button" className="pref-btn" onClick={() => setLang(lang === 'id' ? 'en' : 'id')} aria-label={t('Ganti bahasa ke English')}>
        {lang === 'id' ? 'EN' : 'ID'}
      </button>
      <button type="button" className="pref-btn" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        aria-label={theme === 'light' ? t('Pakai mode gelap') : t('Pakai mode terang')}>
        <Icon name={theme === 'light' ? 'moon' : 'sun'} size={18} />
      </button>
    </div>
  )
}
