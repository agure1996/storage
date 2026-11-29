import { useTranslation } from 'react-i18next';
import { describeError } from '@/shared/api/errors';
import { Button } from './Button';

interface Props {
  error: unknown;
  onRetry?: () => void;
}

/** What went wrong and what to do about it. Never a blank screen, never "Something went wrong" alone. */
export function ErrorState({ error, onRetry }: Props) {
  const { t } = useTranslation();
  const { kind, title, detail } = describeError(error);
  const shownTitle = title ?? t(`errors.${kind}.title`);
  const shownDetail = detail ?? (kind === 'notFound' || kind === 'serverDown' || kind === 'unreachable' ? t(`errors.${kind}.detail`) : '');
  return (
    <div role="alert" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)', alignItems: 'flex-start' }}>
      <strong style={{ fontSize: 'var(--text-lg)' }}>{shownTitle}</strong>
      {shownDetail && <span style={{ color: 'var(--soft)', maxWidth: 560 }}>{shownDetail}</span>}
      {onRetry && (
        <Button onClick={onRetry} variant="secondary">
          {t('actions.tryAgain')}
        </Button>
      )}
    </div>
  );
}
