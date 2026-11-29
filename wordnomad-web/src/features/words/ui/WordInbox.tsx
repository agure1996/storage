import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { useExampleSentences } from '@/features/content';
import { useTarget } from '@/features/language';
import type { Schemas } from '@/shared/api/client';
import { FlipCard, SpeakerButton } from '@/shared/ui';
import { useAnswerWord } from '../api/mutations';
import { bareWord } from '../model/bankWord';
import { fadeSoFar } from '../model/fade';
import { BANDS_WEAKEST_FIRST, countBands, daysUnused, type Band } from '../model/strength';
import styles from './WordInbox.module.css';

type Filter = 'all' | Band;
type View = 'list' | 'cards';

const TONE: Record<Band, string> = { FADING: 'fading', OK: 'known', STRONG: 'strong', LOST: 'lost' };

/** ?band=fading opens the inbox on that band (Today's Slipping tile links here). */
function filterFrom(param: string | null): Filter {
  const band = param?.toUpperCase();
  return BANDS_WEAKEST_FIRST.includes(band as Band) ? (band as Band) : 'all';
}

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A sparkline of a fade, as SVG points in a w × h box (0–100 on the vertical). */
function points(values: number[], w: number, h: number): string {
  // Days when the score would have been over 100 are before the fade could start: they are left off.
  const real = values.filter((v) => v <= 100);
  const series = real.length > 1 ? real : [real[0] ?? values.at(-1) ?? 0, real[0] ?? values.at(-1) ?? 0];
  return series.map((v, i) => `${((i * w) / (series.length - 1)).toFixed(1)},${(h - (Math.min(100, v) * h) / 100).toFixed(1)}`).join(' ');
}

/**
 * Your words as an inbox: filter by band at the top; on the left the list, weakest first, each row with its fade since
 * you last used it and its score; on the right the chosen word: a card you turn over for the meaning, four figures,
 * its fade as a chart against the 50% line, and a sentence that uses it. "Cards" shows every word as a card instead.
 */
export function WordInbox({ words, now, className }: { words: Schemas['Word'][]; now: Date; className?: string }) {
  const { t } = useTranslation('words');
  const target = useTarget();
  const sentences = useExampleSentences();
  const answerWord = useAnswerWord();
  const [params, setParams] = useSearchParams();
  const filter = filterFrom(params.get('band'));
  const [view, setView] = useState<View>('list');
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});

  const counts = countBands(words);
  const shown = words.filter((w) => filter === 'all' || w.band === filter).sort((a, b) => a.currentScore - b.currentScore);
  const chosen = shown.find((w) => w.id === chosenId) ?? shown[0];

  function setFilter(next: Filter) {
    setParams((p) => {
      const copy = new URLSearchParams(p);
      if (next === 'all') copy.delete('band');
      else copy.set('band', next.toLowerCase());
      return copy;
    }, { replace: true });
    setChosenId(null);
  }
  const flip = (id: string) => setFlipped((f) => ({ ...f, [id]: !f[id] }));

  const filters: { value: Filter; label: string; n: number }[] = [
    { value: 'all', label: t('list.filters.all'), n: words.length },
    ...BANDS_WEAKEST_FIRST.map((band) => ({ value: band, label: t(`list.bandNames.${band}`), n: counts[band] })),
  ];

  return (
    <section className={`${styles.inbox} ${className ?? ''}`} aria-labelledby="inbox-title">
      <div className={styles.bar}>
        <h2 id="inbox-title" className={styles.title}>
          {t('list.title')}
        </h2>
        <div className={`glass ${styles.pills}`} role="group" aria-label={t('list.filters.label')}>
          {filters.map((f) => (
            <button key={f.value} type="button" className={styles.pill} aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
              {f.value !== 'all' && <span className={styles.dot} data-tone={TONE[f.value]} />}
              {f.label} <span className="figure">{f.n}</span>
            </button>
          ))}
        </div>
        <div className={`glass ${styles.pills}`} role="group" aria-label={t('inbox.view')}>
          {(['list', 'cards'] as const).map((v) => (
            <button key={v} type="button" className={styles.pill} aria-pressed={view === v} onClick={() => setView(v)}>
              {t(`inbox.${v}`)}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className={`glass ${styles.empty}`}>{words.length === 0 ? t('list.empty') : t('list.emptyBand')}</p>
      ) : view === 'cards' ? (
        <ul className={styles.cards}>
          {shown.map((w) => (
            <li key={w.id}>
              <FlipCard
                className={styles.card}
                flipped={!!flipped[w.id]}
                onFlip={() => flip(w.id)}
                label={flipped[w.id] ? t('inbox.showWord', { text: w.text }) : t('inbox.showMeaning', { text: w.text })}
                front={
                  <>
                    <span className={styles.cardHead} data-tone={TONE[w.band]}>
                      <span>{t(`list.bandNames.${w.band}`)}</span>
                      <span className="figure">{Math.round(w.currentScore)}%</span>
                    </span>
                    <bdi lang={target.code} dir="auto" className={styles.cardWord}>
                      {w.text}
                    </bdi>
                    <span className={styles.meter}>
                      <span data-tone={TONE[w.band]} style={{ width: `${Math.round(w.currentScore)}%` }} />
                    </span>
                  </>
                }
                back={
                  <>
                    <span className={styles.backWord}>
                      <bdi lang={target.code} dir="auto">
                        {w.text}
                      </bdi>
                    </span>
                    <strong className={styles.backMeaning}>{w.translation ?? '—'}</strong>
                  </>
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.panes}>
          <div className={`glass ${styles.list}`}>
            <p className={styles.listHead}>
              <span className={styles.listCount} data-tone={filter === 'all' ? undefined : TONE[filter]}>
                {filter === 'all' ? t('list.filters.all') : t(`list.bandNames.${filter}`)}
              </span>
              <span className={`figure ${styles.listN}`}>{shown.length}</span>
              <span className={styles.listNote}>{t('inbox.weakestFirst')}</span>
            </p>
            <ul className={styles.rows}>
              {shown.map((w) => {
                const score = Math.round(w.currentScore);
                const fade = fadeSoFar(w.currentScore, daysUnused(w.lastUsedAt, now)).slice(-8);
                return (
                  <li key={w.id}>
                    <button type="button" className={styles.row} aria-pressed={w.id === chosen?.id} onClick={() => setChosenId(w.id)}>
                      <span className={styles.rowText}>
                        <bdi lang={target.code} dir="auto" className={styles.rowWord}>
                          {w.text}
                        </bdi>{' '}
                        <span className={styles.rowMeaning}>{w.translation}</span>
                      </span>
                      <svg className={styles.spark} viewBox="0 0 56 18" aria-hidden="true" data-tone={TONE[w.band]}>
                        <polyline points={points(fade, 56, 18)} />
                      </svg>
                      <span className={`figure ${styles.rowScore}`} data-tone={TONE[w.band]}>
                        {t('inbox.percent', { score })}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {chosen && (
            <Detail
              key={chosen.id}
              word={chosen}
              now={now}
              flipped={!!flipped[chosen.id]}
              onFlip={() => flip(chosen.id)}
              sentence={(sentences.data ?? []).find((s) => s.word === bareWord(chosen.text) || new RegExp(`(^|\\s)${escape(bareWord(chosen.text))}(\\s|[.,!?]|$)`, 'i').test(s.text))}
              pending={answerWord.isPending}
              onAnswer={(correct) => answerWord.mutate({ id: chosen.id, correct })}
            />
          )}
        </div>
      )}
    </section>
  );
}

interface DetailProps {
  word: Schemas['Word'];
  now: Date;
  flipped: boolean;
  onFlip: () => void;
  sentence?: Schemas['ExampleSentence'];
  pending: boolean;
  onAnswer: (correct: boolean) => void;
}

/** The chosen word: the card, four figures, its fade since last used, a sentence, and "I used it right / wrong". */
function Detail({ word, now, flipped, onFlip, sentence, pending, onAnswer }: DetailProps) {
  const { t } = useTranslation('words');
  const target = useTarget();
  const score = Math.round(word.currentScore);
  const days = daysUnused(word.lastUsedAt, now);
  const fade = fadeSoFar(word.currentScore, days).filter((v) => v <= 100);
  const line = points(fade, 600, 120);
  const tone = TONE[word.band];

  return (
    <article className={`glass ${styles.detail}`} aria-label={word.text}>
      <div className={styles.detailHead}>
        <FlipCard
          className={styles.hero}
          flipped={flipped}
          onFlip={onFlip}
          label={flipped ? t('inbox.showWord', { text: word.text }) : t('inbox.showMeaning', { text: word.text })}
          front={
            <>
              <span className={styles.heroBand} data-tone={tone}>
                {t(`list.bandNames.${word.band}`)} · {days === 0 ? t('list.usedToday') : t('list.unused', { count: days })}
              </span>
              <bdi lang={target.code} dir="auto" className={styles.heroWord}>
                {word.text}
              </bdi>
              <span className={styles.heroHint}>{t('inbox.turnOver')}</span>
            </>
          }
          back={
            <>
              <span className={styles.backWord}>
                <bdi lang={target.code} dir="auto">
                  {word.text}
                </bdi>
              </span>
              <strong className={styles.heroMeaning}>{word.translation ?? '—'}</strong>
            </>
          }
        />
        <SpeakerButton text={word.text} lang={target.code} />
      </div>

      <dl className={styles.figures}>
        <div>
          <dt data-tone={tone}>{t('inbox.score')}</dt>
          <dd className="figure">{t('inbox.percent', { score })}</dd>
        </div>
        <div>
          <dt data-tone="right">{t('inbox.right')}</dt>
          <dd className="figure">{word.correctCount}</dd>
        </div>
        <div>
          <dt data-tone="tonight">{t('inbox.wrong')}</dt>
          <dd className="figure">{word.wrongCount}</dd>
        </div>
        <div>
          <dt data-tone="known">{t('inbox.lastUsed')}</dt>
          <dd className="figure">{days === 0 ? t('inbox.today') : t('inbox.daysAgo', { count: days })}</dd>
        </div>
      </dl>

      <figure className={styles.chart}>
        <figcaption className={styles.chartHead}>
          <span>{t('inbox.chartTitle')}</span>
          <span className={styles.chartNote}>{t('inbox.chartNote')}</span>
        </figcaption>
        <svg viewBox="0 0 600 120" preserveAspectRatio="none" role="img" aria-label={t('inbox.chartLabel', { text: word.text, from: Math.round(fade[0] ?? score), to: score, count: days })} data-tone={tone}>
          <line x1="0" y1="60" x2="600" y2="60" className={styles.threshold} />
          <polygon points={`0,120 ${line} 600,120`} className={styles.area} />
          <polyline points={line} className={styles.stroke} />
        </svg>
      </figure>

      {sentence && (
        <div className={styles.sentence}>
          <span className={styles.sentenceHead}>{t('inbox.sentence')}</span>
          <p>
            <bdi lang={target.code} dir="auto" className={styles.sentenceText}>
              {sentence.text}
            </bdi>
            <span className={styles.sentenceMeaning}>{sentence.translation}</span>
          </p>
        </div>
      )}

      <div className={styles.answer}>
        <span>{t('inbox.usedIt')}</span>
        <button type="button" className={styles.yes} disabled={pending} aria-label={t('list.markRight', { text: word.text })} onClick={() => onAnswer(true)}>
          {t('inbox.gotRight')}
        </button>
        <button type="button" className={styles.no} disabled={pending} aria-label={t('list.markWrong', { text: word.text })} onClick={() => onAnswer(false)}>
          {t('inbox.gotWrong')}
        </button>
      </div>
    </article>
  );
}
