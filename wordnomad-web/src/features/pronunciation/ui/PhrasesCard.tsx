import { useTranslation } from 'react-i18next';
import { useLanguage } from '@/features/language';
import { Button, Card } from '@/shared/ui';
import type { Pronunciation } from '../hooks/usePronunciation';
import styles from './PhrasesCard.module.css';

/** Phrases from the lessons, and the ones you saved. Tap one to put it in the box and hear it. */
export function PhrasesCard({ phrases, player, className }: { phrases: string[]; player: Pronunciation; className?: string }) {
  const { t } = useTranslation('pronunciation');
  const { target } = useLanguage();
  return (
    <Card className={[styles.card, className ?? ''].join(' ').trim()} aria-label={t('phrases.title')}>
      <h2 className={styles.title}>{t('phrases.title')}</h2>
      <div className={styles.chips}>
        {phrases.map((phrase) => (
          <button key={phrase} type="button" className={styles.chip} lang={target.code} onClick={() => player.load(phrase)}>
            {phrase}
          </button>
        ))}
      </div>

      <h2 className={styles.title}>{t('saved.title')}</h2>
      {player.saved.length === 0 ? (
        <p className={styles.empty}>{t('saved.empty')}</p>
      ) : (
        <ul className={styles.saved} aria-label={t('saved.title')}>
          {player.saved.map((phrase) => (
            <li key={phrase}>
              <button type="button" className={styles.phrase} lang={target.code} onClick={() => player.load(phrase)}>
                {phrase}
              </button>
              <Button variant="ghost" aria-label={t('saved.removeLabel', { phrase })} onClick={() => player.remove(phrase)}>
                {t('saved.remove')}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
