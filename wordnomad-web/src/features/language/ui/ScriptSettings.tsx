import { useTranslation } from 'react-i18next';
import { Segmented } from '@/shared/ui';
import { useScriptPrefs } from '../hooks/useScriptPrefs';
import { useTarget } from '../hooks/useTarget';
import styles from './ScriptSettings.module.css';

/**
 * For a language in another script or with dialects (Arabic): which form you hear and practise (Khaleeji, Egyptian or MSA),
 * and whether to show vowel marks, transliteration and the other form. Opened from the top bar, next to the course
 * flags, only for languages that need it.
 */
/** The main-form choice for the standard language; dialects are chosen by their locale. */
const STANDARD = 'standard';

export function ScriptSettings() {
  const { t } = useTranslation();
  const target = useTarget();
  const [prefs, setPrefs] = useScriptPrefs();
  if (!target.rtl && !target.dialect) return null;

  return (
    <fieldset className={styles.box}>
      <legend className={styles.legend}>{t('script.label', { language: target.name })}</legend>
      {target.dialect && (
        <Segmented<string>
          label={t('script.main')}
          block
          value={prefs.main === 'standard' ? STANDARD : target.dialect.locale}
          onChange={(choice) => setPrefs(choice === STANDARD ? { main: 'standard' } : { main: 'dialect', dialectLocale: choice })}
          options={[
            // flags, not names, so the switch fits the popover however many dialects there are
            ...target.dialects.map((d) => ({ value: d.locale, label: <span className={styles.flag}>{d.flagEmoji}</span>, name: d.name })),
            { value: STANDARD, label: t('script.standard') },
          ]}
        />
      )}
      {target.rtl && (
        <label className={styles.toggle}>
          <input type="checkbox" checked={prefs.vowels} onChange={(e) => setPrefs({ vowels: e.target.checked })} /> {t('script.vowels')}
        </label>
      )}
      <label className={styles.toggle}>
        <input type="checkbox" checked={prefs.transliteration} onChange={(e) => setPrefs({ transliteration: e.target.checked })} /> {t('script.transliteration')}
      </label>
      {target.dialect && (
        <label className={styles.toggle}>
          <input type="checkbox" checked={prefs.dialect} onChange={(e) => setPrefs({ dialect: e.target.checked })} />{' '}
          {t('script.showOther', { form: prefs.main === 'dialect' ? t('script.standard') : target.dialect.name })}
        </label>
      )}
    </fieldset>
  );
}
