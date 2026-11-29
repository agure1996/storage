import { useTranslation } from 'react-i18next';
import { Card, Segmented } from '@/shared/ui';
import { useTarget } from '@/features/language';
import { RATE, type Pronunciation } from '../hooks/usePronunciation';
import styles from './VoiceCard.module.css';

/** Which voice, and how fast. Both are remembered in this browser. */
export function VoiceCard({ player, className }: { player: Pronunciation; className?: string }) {
  const { t } = useTranslation('pronunciation');
  const { dialect } = useTarget();
  return (
    <Card className={[styles.card, className ?? ''].join(' ').trim()} title={t('voice.title')} aria-label={t('voice.title')}>
      <Segmented label={t('voice.label')} value={player.voice} onChange={player.setVoice} options={player.voices.map((v) => ({ value: v, label: t(`voice.${v}`, { dialect: dialect?.name ?? '' }) }))} />
      <label className={styles.speed}>
        <span>
          {t('voice.speed')} <b>{t('voice.times', { rate: player.rate.toFixed(2).replace(/0$/, '') })}</b>
        </span>
        <input type="range" min={RATE.min} max={RATE.max} step={RATE.step} value={player.rate} onChange={(e) => player.setRate(Number(e.target.value))} />
      </label>
    </Card>
  );
}
