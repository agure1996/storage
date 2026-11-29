import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ArabicKeyboard, TargetText, useArabicKeyboard, useLanguage, useMainForm, useTarget } from '@/features/language';
import { stripHarakat } from '@/shared/lib/arabicScript';
import { useRecognition } from '@/shared/hooks/useRecognition';
import { speak } from '@/shared/lib/speech';
import { letterDiff, scoreSpeech, wordDiff } from '@/shared/lib/textMatch';
import { Button, Card, MicButton, Segmented, SpeechResult } from '@/shared/ui';
import type { PracticeSession } from '../hooks/usePracticeSession';
import { comprehensionMatches, markDictation, SPEAKING_PASS } from '../model/marking';
import { scriptOf, type PracticeItem, type PracticeLevel, type PracticeMode } from '../model/practiceItem';
import styles from './PracticeCard.module.css';

/** The exercise: pick a mode and a level, then answer one item at a time. */
export function PracticeCard({ session, className }: { session: PracticeSession; className?: string }) {
  const { t } = useTranslation('practice');
  const { flavour, name: language } = useTarget();
  const { mode, level, round } = session;
  const forms = useMainForm();
  // What is asked, heard and marked: the main form (Khaleeji or MSA for Arabic). The card still shows both forms.
  const item = session.item ? { ...session.item, text: forms.pick(scriptOf(session.item)).text } : null;

  return (
    <Card className={`${styles.card} ${className ?? ''}`} aria-label={t('title')}>
      <Segmented<PracticeMode>
        label={t('modes.label')}
        value={mode}
        onChange={session.setMode}
        options={(['DICTATION', 'COMPREHENSION', 'SPEAKING'] as const).map((m) => ({
          value: m,
          label: (
            <span className={styles.mode}>
              <span lang={flavour(`practice.${m}`, t(`modes.${m}.name`)).lang}>{flavour(`practice.${m}`, t(`modes.${m}.name`)).text}</span>
              <small>{t(`modes.${m}.hint`, { language })}</small>
            </span>
          ),
        }))}
      />
      <Segmented<PracticeLevel>
        label={t('levels.label')}
        value={level}
        onChange={session.setLevel}
        options={[
          { value: 'WORDS', label: t('levels.WORDS') },
          { value: 'SENTENCES', label: t('levels.SENTENCES') },
        ]}
      />
      <div className={styles.stage}>
        {!item ? (
          <p className={styles.note}>{t('empty')}</p>
        ) : mode === 'DICTATION' ? (
          <Dictation key={round} item={item} session={session} />
        ) : mode === 'COMPREHENSION' ? (
          <Comprehension key={round} item={item} session={session} />
        ) : (
          <Speaking key={round} item={item} session={session} />
        )}
      </div>
      {session.saveFailed && (
        <p role="alert" className={styles.error}>
          {t('saveFailed')}
        </p>
      )}
    </Card>
  );
}

/** Says what is asked, in its main form and matching voice. */
function useSay(item: PracticeItem, autoplay: boolean) {
  const forms = useMainForm();
  const args = forms.speakArgs({ ...scriptOf(item) });
  const say = (slow = false) => void speak(args.text, args.lang, { voice: args.voice, rate: slow ? 0.7 : 1 });
  useEffect(() => {
    if (!autoplay) return;
    const timer = setTimeout(() => void speak(args.text, args.lang, { voice: args.voice }), 250);
    return () => clearTimeout(timer);
  }, [autoplay, args.text, args.lang, args.voice]);
  return say;
}

const SpeakerIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={styles.icon}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    <path d="M15.5 9a4 4 0 0 1 0 6" />
  </svg>
);

/** The ask step shared by dictation and comprehension: listen (again, or slower), type, check or give up. */
function ListenAndType({ item, prompt, inputLabel, inputLang, onDone }: { item: PracticeItem; prompt: string; inputLabel: string; inputLang?: string; onDone: (typed: string) => void }) {
  const { t } = useTranslation('practice');
  const say = useSay(item, true);
  const [typed, setTyped] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const targetLang = useTarget().code;
  // Arabic typing only where the answer is in the target language (dictation), not for an English meaning.
  const keyboard = useArabicKeyboard(input, typed, setTyped, inputLang === targetLang);
  useEffect(() => input.current?.focus(), []);

  function check(event: FormEvent) {
    event.preventDefault();
    if (typed.trim()) onDone(typed);
    else input.current?.focus();
  }

  return (
    <form className={styles.form} onSubmit={check}>
      <span className={styles.tag}>{prompt}</span>
      <div className={styles.row}>
        <button type="button" className={styles.play} aria-label={t('playAgain')} onClick={() => say()}>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        </button>
        <Button onClick={() => say(true)}>{t('slower')}</Button>
      </div>
      <input
        ref={input}
        className={styles.answer}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        onKeyDown={keyboard.onKeyDown}
        aria-label={inputLabel}
        lang={inputLang}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
      <ArabicKeyboard keyboard={keyboard} />
      <div className={styles.row}>
        <Button type="submit" variant="primary">
          {t('check')}
        </Button>
        <Button onClick={() => onDone('')}>{t('showMe')}</Button>
      </div>
      <p className={styles.note}>{item.kind === 'word' ? t('letters', { count: [...stripHarakat(item.text)].length }) : t('words', { count: item.text.split(' ').length })}</p>
    </form>
  );
}

function Result({ verdict, tone, children }: { verdict: string; tone: 'right' | 'almost' | 'wrong'; children: ReactNode }) {
  return (
    <>
      <p role="status" className={styles[tone]}>
        {verdict}
      </p>
      {children}
    </>
  );
}

/** Hear the target language, type it. */
function Dictation({ item, session }: { item: PracticeItem; session: PracticeSession }) {
  const { t } = useTranslation('practice');
  const { code: targetLang, name: language } = useTarget();
  const say = useSay(item, false);
  const [typed, setTyped] = useState<string | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (typed !== null) next.current?.focus();
  }, [typed]);

  if (typed === null) {
    return <ListenAndType item={item} prompt={t('dictation.prompt', { language })} inputLabel={t('dictation.label')} inputLang={targetLang} onDone={setTyped} />;
  }
  const mark = markDictation(item, typed);
  const verdict = mark.result === 'right' ? t('right') : mark.result === 'gave-up' ? t('hereItIs') : mark.result === 'almost' ? t('almost', { count: mark.lettersOff }) : t('wrong');
  const letters = stripHarakat(item.text);
  const sameLength = item.kind === 'word' && [...typed.trim()].length === [...letters].length;
  return (
    <Result verdict={verdict} tone={mark.result === 'right' ? 'right' : mark.result === 'almost' ? 'almost' : 'wrong'}>
      {mark.result !== 'right' && mark.result !== 'gave-up' && <p className={styles.note}>{t('youWrote', { typed })}</p>}
      <p className={item.kind === 'word' ? styles.big : styles.sentence} lang={targetLang}>
        {mark.result === 'right' || mark.result === 'gave-up' ? (
          <TargetText {...scriptOf(item)} />
        ) : sameLength ? (
          letterDiff(letters, typed.trim().toLowerCase()).map((l, i) => (
            <span key={i} className={l.right ? undefined : styles.miss}>
              {l.letter}
            </span>
          ))
        ) : (
          wordDiff(item.text, typed).map((w, i) => (
            <span key={i} className={w.right ? undefined : styles.miss}>
              {w.word}{' '}
            </span>
          ))
        )}
      </p>
      <p className={styles.meaning}>{item.translation}</p>
      <div className={styles.row}>
        <Button onClick={() => say()}>
          <SpeakerIcon /> {t('hearAgain')}
        </Button>
        <Button ref={next} variant="primary" onClick={() => void session.answer(mark.result === 'right')}>
          {t('next')} →
        </Button>
      </div>
    </Result>
  );
}

/** Hear the target language, type what it means. Unclear answers are marked by the learner. */
function Comprehension({ item, session }: { item: PracticeItem; session: PracticeSession }) {
  const { t } = useTranslation('practice');
  const say = useSay(item, false);
  const [typed, setTyped] = useState<string | null>(null);

  if (typed === null) {
    return <ListenAndType item={item} prompt={t('comprehension.prompt')} inputLabel={t('comprehension.label')} onDone={setTyped} />;
  }
  const auto = Boolean(typed) && comprehensionMatches(item, typed);
  return (
    <Result verdict={auto ? t('right') : typed ? t('compare') : t('hereItIs')} tone={auto ? 'right' : 'wrong'}>
      {typed && <p className={styles.note}>{t('youWrote', { typed })}</p>}
      <p className={item.kind === 'word' ? styles.big : styles.sentence}>
        <TargetText {...scriptOf(item)} />
      </p>
      <p className={styles.meaning}>{item.translation}</p>
      {auto ? (
        <div className={styles.row}>
          <Button onClick={() => say()}>
            <SpeakerIcon /> {t('hearAgain')}
          </Button>
          <Button variant="primary" onClick={() => void session.answer(true)}>
            {t('next')} →
          </Button>
        </div>
      ) : (
        <>
          {typed && <p className={styles.note}>{t('comprehension.selfMark')}</p>}
          <div className={styles.row}>
            {typed && (
              <Button className={styles.yes} onClick={() => void session.answer(true)}>
                ✓ {t('comprehension.wasRight')}
              </Button>
            )}
            <Button className={typed ? styles.no : undefined} variant={typed ? 'secondary' : 'primary'} onClick={() => void session.answer(false)}>
              {typed ? `✗ ${t('comprehension.wasWrong')}` : `${t('next')} →`}
            </Button>
          </div>
        </>
      )}
    </Result>
  );
}

/** Read it, say it, see what the recogniser understood. */
function Speaking({ item, session }: { item: PracticeItem; session: PracticeSession }) {
  const { t } = useTranslation('practice');
  const { code: targetLang, dialect } = useTarget();
  const { target } = useLanguage();
  const say = useSay(item, false);
  // Listen for the dialect (Gulf or Egyptian Arabic) when that is what you're saying.
  const isDialect = useMainForm().pick(scriptOf(item)).isDialect;
  const recognition = useRecognition(isDialect ? (dialect?.locale ?? target.speechLocale) : target.speechLocale);

  if (!recognition.supported) {
    return <p className={styles.note}>{t('speaking.unsupported')}</p>;
  }
  const heard = recognition.state.status === 'heard' ? scoreSpeech(item.text, recognition.state.guesses) : null;

  return (
    <>
      <span className={styles.tag}>{t('speaking.prompt')}</span>
      <p className={item.kind === 'word' ? styles.big : styles.sentence}>
        <TargetText {...scriptOf(item)} />
      </p>
      <p className={styles.meaning}>{item.translation}</p>
      <Button onClick={() => say()}>
        <SpeakerIcon /> {heard ? t('hearIt') : t('speaking.hearFirst')}
      </Button>
      {heard && <SpeechResult score={heard} lang={targetLang} />}
      <MicButton state={recognition.state} onListen={() => void recognition.listen()} onStop={recognition.stop} label={heard ? t('speaking.tryAgain') : undefined} />
      <div className={styles.row}>
        {heard ? (
          <Button variant="primary" onClick={() => void session.answer(heard.percent >= SPEAKING_PASS)}>
            {t('next')} →
          </Button>
        ) : (
          <Button onClick={session.skip}>{t('skip')}</Button>
        )}
      </div>
    </>
  );
}
