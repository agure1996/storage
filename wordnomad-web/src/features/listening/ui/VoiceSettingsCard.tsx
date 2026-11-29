import { useTranslation } from 'react-i18next';
import type { Schemas } from '@/shared/api/client';
import { useTarget } from '@/features/language';
import { Button, Card, Segmented } from '@/shared/ui';
import { RATE, WOMAN_VOICES, type ListeningAudio } from '../hooks/useListeningAudio';
import styles from './DrillCard.module.css';

/**
 * The women's voice (Dutch has two to choose from) and the dialogue speed (both remembered in this browser), plus
 * Play all and Stop.
 */
export function VoiceSettingsCard({ audio, dialogue }: { audio: ListeningAudio; dialogue: Schemas['Dialogue'] | null }) {
  const { t } = useTranslation('listening');
  const choice = useTarget().code.startsWith('nl');
  return (
    <Card className={styles.card} title={t('voice.title')} aria-label={t('voice.title')}>
      {choice ? (
        <>
          <Segmented label={t('voice.woman')} value={audio.womanVoice} onChange={audio.setWomanVoice} options={WOMAN_VOICES.map((v) => ({ value: v, label: t(`voice.${v}`) }))} />
          <p className={styles.note}>{t('voice.man')}</p>
        </>
      ) : (
        <p className={styles.note}>{t('voice.both')}</p>
      )}
      <label className={styles.speed}>
        <span>
          {t('voice.speed')} <b>{t('voice.times', { rate: audio.rate.toFixed(2).replace(/0$/, '') })}</b>
        </span>
        <input type="range" min={RATE.min} max={RATE.max} step={RATE.step} value={audio.rate} onChange={(e) => audio.setRate(Number(e.target.value))} />
      </label>
      <div className={styles.row}>
        <Button disabled={!dialogue} onClick={() => dialogue && audio.playAll(dialogue.lines, dialogue.speakers)}>
          {t('dialogue.playAll')}
        </Button>
        <Button onClick={audio.stop}>{t('voice.stop')}</Button>
      </div>
    </Card>
  );
}
