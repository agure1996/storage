import { useTranslation } from 'react-i18next';
import { useTarget } from '@/features/language';
import { canPickSpeaker } from '@/shared/lib/audioDevices';
import { speak } from '@/shared/lib/speech';
import { Button, Card, Switch } from '@/shared/ui';
import { useAudioPrefs } from '../hooks/useAudioPrefs';
import { useDevices } from '../hooks/useDevices';
import { isCallMode, labelOf } from '../model/devices';
import { SettingRow } from './SettingRow';
import styles from './Settings.module.css';

/** Sound: which speakers or headphones the native voices play through, a test, and keeping headphones awake. */
export function SpeakersCard({ id }: { id?: string }) {
  const { t } = useTranslation('settings');
  const target = useTarget();
  const [prefs, setPrefs] = useAudioPrefs();
  const devices = useDevices();
  const sample = target.flavour('greeting.morning', 'Good morning');

  return (
    <Card id={id} title={t('speakers.title')} aria-label={t('speakers.title')}>
      {canPickSpeaker() ? (
        <SettingRow label={t('speakers.device')} hint={t('speakers.hint')} htmlFor="speaker-device">
          <select id="speaker-device" className={styles.select} value={prefs.speakerId ?? ''} onChange={(e) => setPrefs({ speakerId: e.target.value || null })}>
            <option value="">{t('systemDefault')}</option>
            {devices.speakers
              .filter((d) => d.deviceId && d.deviceId !== 'default')
              .map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || t('speakers.unnamed', { n: i + 1 })}
                </option>
              ))}
          </select>
        </SettingRow>
      ) : (
        <SettingRow label={t('speakers.device')} hint={t('speakers.notHere')} wide>
          {null}
        </SettingRow>
      )}
      {isCallMode(labelOf(devices.speakers, prefs.speakerId)) && <p className={styles.warn}>{t('speakers.callMode')}</p>}
      <SettingRow label={t('speakers.testLabel')} hint={<span lang={sample.lang}>{sample.text}</span>}>
        <Button onClick={() => void speak(sample.text, target.code)}>{t('speakers.test')}</Button>
      </SettingRow>
      <Switch checked={prefs.keepAwake} onChange={(keepAwake) => setPrefs({ keepAwake })} label={t('speakers.keepAwake.label')} hint={t('speakers.keepAwake.hint')} />
    </Card>
  );
}
