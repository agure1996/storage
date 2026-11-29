import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CLAUDE_MODELS, diffWords } from '@/features/conversation';
import { slug, useAddWord } from '@/features/words';
import { Button, Segmented } from '@/shared/ui';
import type { SentenceCheckSession } from '../hooks/useSentenceCheck';
import styles from './CheckPanel.module.css';

interface Props {
  check: SentenceCheckSession;
  /** The target language's code, for the corrected text and the words. */
  lang: string;
  /** Plays a text in the page's chosen voice and speed. */
  onHear: (text: string) => void;
  /** Checks the text again (after a failure). */
  onRetry: () => void;
}

/**
 * What Claude made of the text: the correction with its changes marked and a ▶ to hear it, why it changed, the
 * translation (hidden until asked for, so you guess first), and the words worth keeping, each one click from your list.
 * Everything here is shown as text, never as HTML.
 */
export function CheckPanel({ check, lang, onHear, onRetry }: Props) {
  const { t } = useTranslation('pronunciation');
  const { t: tc } = useTranslation('conversation');
  const { state } = check;

  return (
    <section className={styles.panel} aria-label={t('check.label')}>
      <Segmented
        label={t('check.model')}
        value={check.model}
        onChange={check.setModel}
        options={CLAUDE_MODELS.map((m) => ({
          value: m.id,
          label: tc(`claude.models.${m.labelKey}`),
        }))}
      />
      {state.status === 'idle' && <p className={styles.hint}>{t('check.hint')}</p>}
      {state.status === 'short' && <p className={styles.hint}>{t('check.short')}</p>}
      {state.status === 'checking' && (
        <p className={styles.hint} role="status">
          {t('check.checking')}
        </p>
      )}
      {state.status === 'failed' && (
        <div className={styles.failed} role="alert">
          <span>{tc(`problems.${state.problem}`)}</span>
          <Button variant="ghost" onClick={onRetry}>
            {t('check.retry')}
          </Button>
        </div>
      )}
      {state.status === 'done' && <Result key={state.result.original + state.result.model} result={state.result} lang={lang} onHear={onHear} />}
    </section>
  );
}

function Result({
  result,
  lang,
  onHear,
}: {
  result: Extract<SentenceCheckSession['state'], { status: 'done' }>['result'];
  lang: string;
  onHear: (text: string) => void;
}) {
  const { t } = useTranslation('pronunciation');
  const [showTranslation, setShowTranslation] = useState(false);

  return (
    <>
      {result.changed ? (
        <div className={styles.better}>
          <p className={styles.line}>
            <span className={styles.key}>{t('check.better')}</span>
            <span lang={lang} dir="auto">
              {diffWords(result.original, result.corrected, { exact: true }).map((part, i) => {
                const Tag = part.change === 'removed' ? 'del' : part.change === 'added' ? 'ins' : 'span';
                return <Tag key={i}>{part.text} </Tag>;
              })}
            </span>
            <button type="button" className={styles.hear} aria-label={t('check.hearBetter')} onClick={() => onHear(result.corrected)}>
              <PlayIcon />
            </button>
          </p>
          {result.reason && <p className={styles.reason}>{result.reason}</p>}
        </div>
      ) : (
        <p className={styles.ok}>{t('check.looksRight')}</p>
      )}

      <div className={styles.translation}>
        <Button variant="ghost" aria-expanded={showTranslation} onClick={() => setShowTranslation((v) => !v)}>
          {showTranslation ? t('check.hideTranslation') : t('check.showTranslation')}
        </Button>
        {showTranslation && <p className={styles.meaning}>{result.translation}</p>}
      </div>

      {result.words.length > 0 && (
        <div className={styles.words}>
          <h4 className={styles.wordsTitle}>{t('check.words')}</h4>
          <ul className={styles.list}>
            {result.words.map((w) => (
              <WordRow key={w.word} word={w.word} meaning={w.meaning} lang={lang} onHear={onHear} />
            ))}
          </ul>
        </div>
      )}

      <p className={styles.cost}>{t('check.cost', { cost: result.costUsd.toFixed(4) })}</p>
    </>
  );
}

function WordRow({ word, meaning, lang, onHear }: { word: string; meaning: string; lang: string; onHear: (text: string) => void }) {
  const { t } = useTranslation('pronunciation');
  const addWord = useAddWord();
  const [added, setAdded] = useState(false);

  return (
    <li className={styles.word}>
      <button type="button" className={styles.wordText} lang={lang} dir="auto" onClick={() => onHear(word)}>
        {word}
      </button>
      <span className={styles.wordMeaning}>{meaning}</span>
      <Button
        variant="ghost"
        disabled={added || addWord.isPending}
        aria-label={added ? undefined : t('check.addWord', { word })}
        onClick={() => addWord.mutate({ id: slug(word), text: word, translation: meaning }, { onSuccess: () => setAdded(true) })}
      >
        {added ? t('check.added') : t('check.add')}
      </Button>
    </li>
  );
}

export function PlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
      <path d="M8 5v14l11-7z" fill="currentColor" />
    </svg>
  );
}
