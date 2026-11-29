import { useTranslation } from 'react-i18next';
import { useLanguage, useTarget } from '@/features/language';
import { useRecognition } from '@/shared/hooks/useRecognition';
import { Button, Card, MicButton, Switch } from '@/shared/ui';
import { useAudioPrefs } from '../hooks/useAudioPrefs';
import { useDevices } from '../hooks/useDevices';
import { useMicLevel } from '../hooks/useMicLevel';
import { defaultDeviceName, isCallMode, labelOf } from '../model/devices';
import { SettingGroup, SettingRow } from './SettingRow';
import styles from './Settings.module.css';

type CleanUp = 'noiseSuppression' | 'echoCancellation' | 'autoGainControl';
const CLEAN_UPS: CleanUp[] = ['noiseSuppression', 'echoCancellation', 'autoGainControl'];

/**
 * The microphone, in the order you'd set it up: pick it, check it hears you (a loudness bar), check it understands
 * the language you're learning (a speech test), then how its sound is cleaned up. Troubleshooting is folded away.
 */
export function MicrophoneCard({ id }: { id?: string }) {
  const { t } = useTranslation('settings');
  const target = useTarget();
  const [prefs, setPrefs] = useAudioPrefs();
  const devices = useDevices();
  const meter = useMicLevel(prefs);
  const defaultMic = defaultDeviceName(devices.mics);
  const chosenMic = labelOf(devices.mics, prefs.micId);
  const { speechLocale } = useLanguage().target;
  const recognition = useRecognition(speechLocale);
  const differs = Boolean(defaultMic && chosenMic && chosenMic !== defaultMic);

  return (
    <Card id={id} title={t('mic.title')} aria-label={t('mic.title')}>
      <SettingRow label={t('mic.device')} hint={t('mic.deviceHint')} htmlFor="mic-device">
        <select id="mic-device" className={styles.select} value={prefs.micId ?? ''} onChange={(e) => setPrefs({ micId: e.target.value || null })}>
          <option value="">{t('systemDefault')}</option>
          {devices.mics
            .filter((d) => d.deviceId && d.deviceId !== 'default')
            .map((d, i) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || t('mic.unnamed', { n: i + 1 })}
              </option>
            ))}
        </select>
      </SettingRow>
      {(differs || isCallMode(defaultMic)) && <p className={styles.warn}>{isCallMode(defaultMic) ? t('mic.callModeDefault') : t('mic.differs')}</p>}
      {!devices.named && (
        <SettingRow label={t('mic.namesLabel')} hint={devices.blocked ? t('mic.blocked') : t('mic.namesHint')}>
          <Button onClick={() => void devices.allow()}>{t('mic.showNames')}</Button>
        </SettingRow>
      )}

      <SettingGroup title={t('mic.check')}>
        <SettingRow label={t('mic.hears')} hint={meter.failed ? t('mic.blocked') : t('mic.testHint')} wide>
          <Button onClick={meter.toggle} aria-pressed={meter.on}>
            {meter.on ? t('mic.stopTest') : t('mic.test')}
          </Button>
          <span className={styles.meter} role="meter" aria-label={t('mic.level')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(meter.level * 100)}>
            <span style={{ width: `${Math.round(meter.level * 100)}%` }} />
          </span>
        </SettingRow>
        <SettingRow label={t('mic.understands', { language: target.name })} hint={t('mic.sayItHint', { language: target.name })}>
          {recognition.state.status === 'heard' && (
            <span className={styles.heard} lang={target.code}>
              {recognition.state.guesses[0]}
            </span>
          )}
          <MicButton size="md" state={recognition.state} onListen={() => void recognition.listen()} onStop={recognition.stop} label={t('mic.sayIt', { language: target.name })} />
        </SettingRow>
      </SettingGroup>

      <SettingGroup title={t('mic.cleanUp')}>
        {CLEAN_UPS.map((key) => (
          <Switch key={key} checked={prefs[key]} onChange={(on) => setPrefs({ [key]: on })} label={t(`mic.${key}.label`)} hint={t(`mic.${key}.hint`)} />
        ))}
      </SettingGroup>

      <details className={styles.more}>
        <summary>{t('mic.trouble')}</summary>
        {defaultMic && <p>{t('mic.browserDefault', { name: defaultMic })}</p>}
        <p>{t('mic.browserNote')}</p>
      </details>
    </Card>
  );
}
