import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { Card } from '@/shared/ui';
import type { Pronunciation } from '../hooks/usePronunciation';
import styles from './GuideTable.module.css';

/** Every vowel spelling, what it sounds like, and a real word to hear it in. */
export function VowelGuide({ groups, player, className }: { groups: Schemas['VowelGroup'][]; player: Pronunciation; className?: string }) {
  const { t } = useTranslation('pronunciation');
  const { target } = useLanguage();
  return (
    <Card className={[styles.card, className ?? ''].join(' ').trim()} title={t('vowels.title')} aria-label={t('vowels.title')}>
      <p className={styles.note}>{t('vowels.note')}</p>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>{t('vowels.spelling')}</th>
              <th>{t('vowels.soundsLike')}</th>
              <th>{t('vowels.example')}</th>
              <th>{t('vowels.meaning')}</th>
            </tr>
          </thead>
          {groups.map((group) => (
            <tbody key={group.title}>
              <tr className={styles.group}>
                <th colSpan={4} scope="rowgroup">
                  {group.title}
                </th>
              </tr>
              {group.sounds.map((sound) => (
                <tr key={sound.spelling}>
                  <td className={styles.spelling} lang={target.code}>
                    {sound.spelling}
                  </td>
                  <td>{sound.soundsLike}</td>
                  <td>
                    {sound.example ? (
                      <button type="button" className={styles.play} lang={target.code} aria-label={t('hear', { text: sound.example })} onClick={() => player.playPart(sound.example as string)}>
                        {sound.example}
                      </button>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className={styles.meaning}>{sound.meaning}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </Card>
  );
}
