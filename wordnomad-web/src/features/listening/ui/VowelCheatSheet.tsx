import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { googleTranslateUrl } from '@/shared/lib/googleTranslate';
import { Card } from '@/shared/ui';
import { DRILL_RATE, type ListeningAudio } from '../hooks/useListeningAudio';
import { PlayChip } from './PlayChip';
import styles from './DrillCard.module.css';

/**
 * Each vowel with an English sound-alike: hear the English, the Dutch word, or both back to back.
 * Only the vowels that have a sound-alike (an `anchor`) are shown.
 */
export function VowelCheatSheet({ groups, audio }: { groups: Schemas['VowelGroup'][]; audio: ListeningAudio }) {
  const { t } = useTranslation('listening');
  const { pair, target } = useLanguage();
  const withAnchors = groups.map((g) => ({ ...g, sounds: g.sounds.filter((s) => s.anchor && s.example) })).filter((g) => g.sounds.length);
  return (
    <Card className={styles.card} title={<span lang={target.code}>{t('vowels.title')}</span>} aria-label={t('vowels.label')}>
      <p className={styles.note}>{t('vowels.note')}</p>
      {withAnchors.map((group) => (
        <div key={group.title} className={styles.group}>
          <h3 className={styles.subTitle}>{group.title}</h3>
          <ul className={styles.list}>
            {group.sounds.map((sound) => {
              const anchor = sound.anchor as string;
              const word = sound.example as string;
              const key = `vowel-${sound.spelling}`;
              return (
                <li key={sound.spelling} className={styles.vowel}>
                  <span className={styles.spelling} lang={target.code}>
                    {sound.spelling}
                  </span>
                  <span className={styles.tip}>{sound.soundsLike}</span>
                  <div className={styles.row}>
                    <PlayChip playing={audio.playing === `${key}-en`} label={t('vowels.english', { word: anchor })} onClick={() => audio.sayEnglish(`${key}-en`, anchor)}>
                      EN: {anchor}
                    </PlayChip>
                    <PlayChip strong lang={target.code} playing={audio.playing === `${key}-nl`} label={t('vowels.dutch', { word })} onClick={() => audio.say(`${key}-nl`, word, DRILL_RATE)}>
                      NL: {word}
                    </PlayChip>
                    <PlayChip playing={audio.playing === `${key}-both`} label={t('vowels.compareLabel', { anchor, word })} onClick={() => audio.compare(`${key}-both`, anchor, word)}>
                      {t('vowels.compare')}
                    </PlayChip>
                    <span className={styles.meaning}>{sound.meaning}</span>
                    <a className={styles.link} href={googleTranslateUrl(word, target.code, pair.source)} target="_blank" rel="noopener noreferrer">
                      Google ↗
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </Card>
  );
}
