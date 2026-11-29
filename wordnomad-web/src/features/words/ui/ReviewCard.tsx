import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ArabicKeyboard, FlavourTitle, TargetText, useArabicKeyboard, useMainForm, useTarget, type BothForms } from '@/features/language';
import { stripHarakat } from '@/shared/lib/arabicScript';
import { Button, Card, FlipCard, ProgressBar, Segmented } from '@/shared/ui';
import type { ReviewRound } from '../hooks/useReviewRound';
import { grade, letterDiff, splitArticle } from '../model/grading';
import styles from './ReviewCard.module.css';

const SpeakerIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={styles.icon}>
    <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
    <path d="M15.5 9a4 4 0 0 1 0 6" />
  </svg>
);

/** Today's round of ten words: the main thing to do on this page. */
export function ReviewCard({ round, className }: { round: ReviewRound; className?: string }) {
  const { t } = useTranslation('words');
  const { name: language, flavourLabel } = useTarget();
  const { index, total, done } = round;

  return (
    <Card className={`${styles.review} ${className ?? ''}`} title={<FlavourTitle flavourKey="words.review" meaning={t('review.title')} gloss={false} />} aside={done ? undefined : t('review.progress', { current: index + 1, total })} aria-label={flavourLabel('words.review', t('review.title'), false)}>
      <Segmented
        label={t('review.modes.label')}
        value={round.mode}
        onChange={round.setMode}
        options={[
          { value: 'read', label: t('review.modes.read', { language }) },
          { value: 'type', label: t('review.modes.type', { language }) },
        ]}
      />
      <ProgressBar value={total ? Math.min(index, total) / total : 0} label={t('review.progress', { current: Math.min(index, total), total })} />
      <div className={styles.stage}>
        {done ? <Finished round={round} /> : round.mode === 'read' ? <ReadCard round={round} /> : <TypeCard key={index} round={round} />}
      </div>
      {round.saveFailed && (
        <p role="alert" className={styles.error}>
          {t('review.saveFailed')}
        </p>
      )}
    </Card>
  );
}

/** Says a word in its main form (Khaleeji or MSA for Arabic, see ScriptSettings). */
function useSay() {
  const forms = useMainForm();
  return (text: BothForms) => void forms.say(text);
}

/** Dutch → English: see the word, hear it, think of the meaning, then say honestly whether you knew it. */
function ReadCard({ round }: { round: ReviewRound }) {
  const { t } = useTranslation('words');
  const target = useTarget();
  const say = useSay();
  const { shown } = round;
  if (!shown) return null;

  const tag = shown.card.kind === 'new' ? t('review.newWord') : t('review.dueWord');
  return (
    <>
      {/* The word on a card: turn it over (click or Space) for the meaning, then say honestly whether you knew it. */}
      <FlipCard
        className={styles.flip}
        flipped={round.revealed}
        onFlip={() => {
          if (!round.revealed) round.reveal();
        }}
        label={round.revealed ? shown.text : t('review.showMeaning')}
        front={
          <>
            <span className={styles.tag}>{tag}</span>
            <span className={styles.big}>
              <TargetText text={shown.text} transliteration={shown.transliteration} dialect={shown.dialect} dialectTransliteration={shown.dialectTransliteration} />
            </span>
            <span className={styles.turn}>{t('inbox.turnOver')}</span>
          </>
        }
        back={
          <>
            <span className={styles.backWord}>
              <bdi lang={target.code} dir="auto">
                {shown.text}
              </bdi>
            </span>
            <strong className={styles.meaning}>{shown.translation}</strong>
          </>
        }
      />
      <div className={styles.row}>
        <Button onClick={() => say(shown)}>
          <SpeakerIcon /> {t('review.hearIt')}
        </Button>
        {round.revealed && (
          <>
            <Button className={styles.yes} disabled={round.saving} onClick={() => void round.answer(true)}>
              ✓ {t('review.knewIt')}
            </Button>
            <Button className={styles.no} disabled={round.saving} onClick={() => void round.answer(false)}>
              ✗ {t('review.didnt')}
            </Button>
          </>
        )}
      </div>
    </>
  );
}

/** English → Dutch: type the word; the answer is marked and the right spelling shown, letter by letter. */
function TypeCard({ round }: { round: ReviewRound }) {
  const { t } = useTranslation('words');
  const language = useTarget().name;
  const targetLang = useTarget().code;
  const say = useSay();
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const keyboard = useArabicKeyboard(input, text, setText);
  const { t: tc } = useTranslation();
  const target = useTarget();
  const forms = useMainForm();
  const { shown, typed } = round;
  // The form to type: Khaleeji or MSA for Arabic (the other one is accepted too).
  const picked = shown ? forms.pick(shown) : null;
  const want = picked ? splitArticle(picked.text) : { article: '', word: '' };
  const full = (want.article ? `${want.article} ` : '') + want.word;
  // Arabic letters without the vowel marks: what the learner types and what the letter count means.
  const letters = stripHarakat(want.word);

  useEffect(() => {
    if (typed === null) {
      input.current?.focus();
    } else {
      next.current?.focus();
      if (shown) say({ ...shown, text: full, dialect: picked?.isDialect ? full : shown.dialect });
    }
    // say the answer once, when it is first shown
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typed, shown?.text]);

  if (!shown) return null;

  function check(event: FormEvent) {
    event.preventDefault();
    if (text.trim()) round.submitTyped(text);
    else input.current?.focus();
  }

  if (typed === null) {
    return (
      <form className={styles.typeForm} onSubmit={check}>
        <span className={styles.tag}>
          {shown.card.kind === 'new' ? t('review.newWord') : t('review.dueWord')} · {t('review.typeHint', { language })}
        </span>
        <p className={styles.big}>{shown.translation}</p>
        <p className={styles.hint}>
          {t('review.letters', { count: [...letters].length })}
          {want.article && ` · ${t('review.nounHint')}`}
        </p>
        <input
          ref={input}
          className={styles.answer}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={keyboard.onKeyDown}
          aria-label={t('review.answerLabel', { language })}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          lang={targetLang}
        />
        <ArabicKeyboard keyboard={keyboard} />
        <div className={styles.row}>
          <Button type="submit" variant="primary">
            {t('review.check')}
          </Button>
          <Button onClick={() => round.submitTyped('')}>{t('review.dontKnow')}</Button>
        </div>
      </form>
    );
  }

  const result = grade(picked?.text ?? shown.text, typed, [picked?.other?.text]);
  const verdict = result.ok
    ? result.missingArticle
      ? t('review.rightAddArticle', { article: want.article, word: want.word })
      : t('review.right')
    : result.reason === 'wrong-article'
      ? t('review.wrongArticle', { article: want.article })
      : result.reason === 'gave-up'
        ? t('review.gaveUp')
        : t('review.wrong');
  const showDiff = !result.ok && result.reason === 'wrong-word' && [...result.typedWord].length === [...letters].length;

  return (
    <>
      <span className={styles.tag}>{shown.translation}</span>
      <p role="status" className={result.ok ? styles.verdictRight : styles.verdictWrong}>
        {verdict}
      </p>
      {!result.ok && result.reason === 'wrong-word' && <p className={styles.hint}>{t('review.youTyped', { typed })}</p>}
      <p className={styles.big} lang={targetLang}>
        {showDiff ? (
          <>
            {want.article && `${want.article} `}
            {letterDiff(letters, result.typedWord).map((l, i) => (
              <span key={i} className={l.right ? undefined : styles.wrongLetter}>
                {l.letter}
              </span>
            ))}
          </>
        ) : (
          full
        )}
      </p>
      {picked?.other && (
        <p className={styles.hint}>
          {picked.other.isDialect ? target.dialect?.name : tc('script.standard')}:{' '}
          <span lang={picked.other.isDialect ? target.dialect?.locale : targetLang}>{picked.other.text}</span>
        </p>
      )}
      <Button onClick={() => say({ ...shown, text: full, dialect: picked?.isDialect ? full : shown.dialect })}>
        <SpeakerIcon /> {t('review.hearIt')}
      </Button>
      <Button ref={next} variant="primary" disabled={round.saving} onClick={() => void round.answer(result.ok)}>
        {t('review.next')} →
      </Button>
    </>
  );
}

function Finished({ round }: { round: ReviewRound }) {
  const { t } = useTranslation('words');
  return (
    <>
      <span className={styles.tag}>{t('review.doneTitle')}</span>
      <p className={styles.big}>{t('review.doneScore', { right: round.right, total: round.total })}</p>
      <p className={styles.hint}>{t('review.doneNote')}</p>
      <Button onClick={round.again}>{t('review.again')}</Button>
    </>
  );
}
