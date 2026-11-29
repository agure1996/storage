import { useTranslation } from 'react-i18next';
import { Card, Segmented } from '@/shared/ui';
import { useClaudeUsage } from '../api/claude';
import type { ConversationSession } from '../hooks/useConversation';
import { CLAUDE_MODELS } from '../model/claudeModels';
import styles from './RailCard.module.css';

const dollars = (usd: number) => `$${usd.toFixed(usd < 0.1 ? 3 : 2)}`;

/** Which model marks your messages, and what it has cost. The API key lives on the server, never in the page. */
export function ClaudeCard({ session }: { session: ConversationSession }) {
  const { t } = useTranslation('conversation');
  const usage = useClaudeUsage();
  return (
    <Card className={styles.card} title={t('claude.title')} aria-label={t('claude.title')}>
      <Segmented label={t('claude.model')} value={session.model} onChange={session.setModel} options={CLAUDE_MODELS.map((m) => ({ value: m.id, label: t(`claude.models.${m.labelKey}`) }))} />
      {usage.data && !usage.data.configured ? (
        <p className={styles.warn}>{t('claude.notConfigured')}</p>
      ) : (
        <dl className={styles.tally}>
          <div>
            <dt>{t('claude.thisConversation')}</dt>
            <dd>{dollars(session.shown.costUsd)}</dd>
          </div>
          {usage.data && (
            <div>
              <dt>{t('claude.thisMonth')}</dt>
              <dd>{t('claude.ofBudget', { spent: dollars(usage.data.spentUsd), budget: dollars(usage.data.budgetUsd) })}</dd>
            </div>
          )}
        </dl>
      )}
      <p className={styles.note}>{t('claude.note')}</p>
    </Card>
  );
}
