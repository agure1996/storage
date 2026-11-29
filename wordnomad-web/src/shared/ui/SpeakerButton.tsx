import { useTranslation } from 'react-i18next';
import type { VoiceKind } from '@/shared/lib/audioLibrary';
import { speak } from '@/shared/lib/speech';
import styles from './SpeakerButton.module.css';

interface Props {
  text: string;
  lang: string;
  size?: 'sm' | 'md';
  /** Which recorded voice (default: the woman's). */
  voice?: VoiceKind;
}

/** Reads a word or phrase aloud in the given language, with a native voice. */
export function SpeakerButton({ text, lang, size = 'md', voice }: Props) {
  const { t } = useTranslation();
  return (
    <button type="button" className={`${styles.speaker} ${styles[size]}`} aria-label={t('speaker.hear', { text })} onClick={() => void speak(text, lang, voice ? { voice } : undefined)}>
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M11 5 6 9H3v6h3l5 4z" />
        <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      </svg>
    </button>
  );
}
