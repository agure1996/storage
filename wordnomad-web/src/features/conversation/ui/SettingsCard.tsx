import { useTranslation } from 'react-i18next';
import { Card, Segmented } from '@/shared/ui';
import type { ConversationSession } from '../hooks/useConversation';
import { LEVELS, MODES } from '../model/conversation';
import styles from './RailCard.module.css';
import { useTarget } from '@/features/language';

/** The situation, how you answer (typing or a voice note), the partner's level and how they talk. */
export function SettingsCard({ session }: { session: ConversationSession }) {
  const targetLang = useTarget().code;
  const { t } = useTranslation('conversation');
  const locked = session.busy || session.reviewing;
  return (
    <Card className={styles.card} aria-label={t('settings.label')}>
      <div className={styles.block}>
        <span className={styles.label} id="scene-label">
          {t('settings.scene')}
        </span>
        <div className={styles.chips} role="group" aria-labelledby="scene-label">
          {session.scenes.map((scene) => (
            <button
              key={scene.id}
              type="button"
              lang={targetLang}
              className={styles.chip}
              aria-pressed={!session.viewing && scene.id === session.current.scene}
              disabled={locked}
              onClick={() => session.start(scene.id)}
            >
              {scene.label}
            </button>
          ))}
        </div>
      </div>
      <div className={styles.block}>
        <span className={styles.label}>{t('settings.mode')}</span>
        <Segmented label={t('settings.mode')} value={session.current.mode} onChange={session.setMode} options={MODES.map((m) => ({ value: m, label: t(`settings.modes.${m}`) }))} />
      </div>
      <div className={styles.block}>
        <span className={styles.label}>{t('settings.level')}</span>
        <Segmented label={t('settings.level')} value={session.current.level} onChange={session.setLevel} options={LEVELS.map((l) => ({ value: l, label: t(`settings.levels.${l}`) }))} />
      </div>
      <div className={styles.block}>
        <span className={styles.label}>{t('settings.style')}</span>
        <Segmented label={t('settings.style')} value={session.style.id} onChange={session.setStyle} options={session.guide.styles.map((s) => ({ value: s.id, label: s.label }))} />
        <p className={styles.note}>{session.style.note}</p>
      </div>
    </Card>
  );
}
