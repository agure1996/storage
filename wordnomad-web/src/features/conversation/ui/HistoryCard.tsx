import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui';
import { useConversationHistory } from '../api/conversations';
import type { ConversationSession } from '../hooks/useConversation';
import { scoreTone } from './scoreTone';
import styles from './RailCard.module.css';
import { useTarget } from '@/features/language';

/** Finished conversations from the server, to read back and replay. Click again to go back to the current one. */
export function HistoryCard({ session }: { session: ConversationSession }) {
  const targetLang = useTarget().code;
  const { t, i18n } = useTranslation('conversation');
  const history = useConversationHistory();
  const finished = (history.data ?? []).filter((c) => c.ended && c.id !== session.current.id);
  const when = (iso: string) => new Date(iso).toLocaleString(i18n.language, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const label = (scene: string) => session.guide.scenes.find((s) => s.id === scene)?.label ?? scene;
  return (
    <Card className={styles.card} title={t('history.title')} aria-label={t('history.title')}>
      {finished.length ? (
        <ul className={styles.history}>
          {finished.map((c) => (
            <li key={c.id}>
              <button type="button" aria-current={session.viewing?.id === c.id} onClick={() => session.view(c.id)}>
                <span lang={targetLang}>
                  {label(c.scene)}
                  {c.answerMode === 'voice' ? t('history.voice') : ''}
                </span>
                <b className={scoreTone(c.averageScore ?? 0)}>{c.averageScore ? c.averageScore.toFixed(1) : '–'}</b>
                <small>{when(c.startedAt)}</small>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.note}>{history.isError ? t('history.failed') : t('history.empty')}</p>
      )}
    </Card>
  );
}
