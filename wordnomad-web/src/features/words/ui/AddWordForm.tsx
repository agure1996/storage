import { useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '@/shared/ui';
import { useAddWord } from '../api/mutations';
import { slug } from '../model/slug';
import styles from './AddWordForm.module.css';
import { ArabicKeyboard, useArabicKeyboard, useTarget } from '@/features/language';

/** Add a word you came across. It starts as "fading", so it turns up in your next round. */
export function AddWordForm({ className }: { className?: string }) {
  const { t } = useTranslation('words');
  const { code: targetLang, name: language } = useTarget();
  const addWord = useAddWord();
  const [text, setText] = useState('');
  const [translation, setTranslation] = useState('');
  const [added, setAdded] = useState<string | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const keyboard = useArabicKeyboard(box, text, setText);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const clean = text.trim().replace(/\s+/g, ' ');
    if (!clean) return;
    await addWord.mutateAsync({ id: slug(clean), text: clean, translation: translation.trim() || undefined });
    setAdded(clean);
    setText('');
    setTranslation('');
  }

  return (
    <Card className={className} title={t('add.title')} aria-label={t('add.title')}>
      <form className={styles.form} onSubmit={(e) => void submit(e)}>
        <input ref={box} className={styles.input} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={keyboard.onKeyDown} placeholder={t('add.text', { language })} aria-label={t('add.textLabel', { language })} lang={targetLang} required />
        <ArabicKeyboard keyboard={keyboard} remember={false} />
        <input className={styles.input} value={translation} onChange={(e) => setTranslation(e.target.value)} placeholder={t('add.translation')} aria-label={t('add.translationLabel')} />
        <Button type="submit" variant="secondary" disabled={addWord.isPending}>
          {t('add.submit')}
        </Button>
      </form>
      {added && !addWord.isError && (
        <p role="status" className={styles.note}>
          {t('add.added', { text: added })}
        </p>
      )}
      {addWord.isError && (
        <p role="alert" className={styles.error}>
          {addWord.error.message}
        </p>
      )}
    </Card>
  );
}
