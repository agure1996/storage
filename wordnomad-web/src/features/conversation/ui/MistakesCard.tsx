import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui';
import type { Conversation } from '../model/conversation';
import { toneOf, typeKey } from './issueTypes';
import styles from './RailCard.module.css';

/** How many mistakes of each type came up in this conversation, most first. */
export function MistakesCard({ conversation }: { conversation: Conversation }) {
  const { t } = useTranslation('conversation');
  const entries = Object.entries(conversation.tally).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map((e) => e[1]));
  const marked = conversation.turns.some((turn) => turn.role === 'you' && turn.fb);
  return (
    <Card className={styles.card} title={t('mistakes.title')} aria-label={t('mistakes.title')}>
      {entries.length ? (
        <ul className={styles.bars}>
          {entries.map(([type, count]) => (
            <li key={type} className={toneOf(type)}>
              <span>{t(`types.${typeKey(type)}`)}</span>
              <b>{count}</b>
              <span className={styles.bar} aria-hidden="true">
                <i style={{ width: `${(count / max) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.note}>{marked ? t('mistakes.none') : t('mistakes.nothingYet')}</p>
      )}
    </Card>
  );
}
