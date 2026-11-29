import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArabicKeyboard, FlavourTitle, TargetText, useArabicKeyboard, useMainForm, useTarget } from '@/features/language';
import { Button, Card, Segmented, SpeakerButton } from '@/shared/ui';
import { guessArticle, searchDictionary, spokenForm, type DictionaryFilter, type WordBankEntry } from '../model/dictionary';
import styles from './Dictionary.module.css';

const PAGE = 40;

/**
 * The word bank as a dictionary: search either language, see each noun's article, hear it said. A language without
 * articles in the word bank (Arabic) gets no article filters or rules, and shows the dialect form under each word.
 */
export function Dictionary({ entries, className }: { entries: WordBankEntry[]; className?: string }) {
  const { t } = useTranslation('words');
  const { flavourLabel, name } = useTarget();
  const forms = useMainForm();
  const [query, setQuery] = useState('');
  const hasArticles = entries.some((e) => e.article !== 'NONE');
  const [filter, setFilter] = useState<DictionaryFilter>(hasArticles ? 'nouns' : 'all');
  const [limit, setLimit] = useState(PAGE);
  const box = useRef<HTMLInputElement>(null);
  const search = (next: string) => {
    setQuery(next);
    setLimit(PAGE);
  };
  // The search takes English too, so here only the on-screen keys type Arabic (no onKeyDown remapping).
  const keyboard = useArabicKeyboard(box, query, search);

  const rows = searchDictionary(entries, filter, query);
  const guess = hasArticles ? guessArticle(entries, query) : null;
  const shown = rows.slice(0, limit);

  return (
    <Card className={className} title={<FlavourTitle flavourKey="words.dictionary" meaning={t('dictionary.title')} />} aria-label={flavourLabel('words.dictionary', t('dictionary.title'))}>
      <input
        ref={box}
        type="search"
        className={styles.search}
        value={query}
        onChange={(e) => search(e.target.value)}
        placeholder={t('dictionary.search', { language: name })}
        aria-label={t('dictionary.searchLabel')}
        autoComplete="off"
      />
      <ArabicKeyboard keyboard={keyboard} physical={false} remember={false} />
      {hasArticles && (
      <Segmented<DictionaryFilter>
        label={t('dictionary.filters.label')}
        value={filter}
        onChange={(f) => {
          setFilter(f);
          setLimit(PAGE);
        }}
        options={(['nouns', 'DE', 'HET', 'PLURAL', 'all'] as const).map((f) => ({ value: f, label: t(`dictionary.filters.${f}`) }))}
      />
      )}
      {guess && (
        <p className={`${styles.guess} ${styles[guess.article]}`}>
          {t('dictionary.guess', { query: query.trim().toLowerCase(), part: guess.text, article: guess.article === 'HET' ? 'het' : 'de' })}
        </p>
      )}
      <p className={styles.count}>{query.trim() ? t('dictionary.matches', { count: rows.length }) : t('dictionary.count', { count: rows.length })}</p>
      <ul className={styles.list}>
        {shown.map((entry) => (
          <li key={entry.rank} className={hasArticles ? styles.row : `${styles.row} ${styles.noBadge}`}>
            {hasArticles && (
              <span className={`${styles.badge} ${styles[entry.article]}`}>
                {entry.article === 'DE' ? 'de' : entry.article === 'HET' ? 'het' : entry.article === 'PLURAL' ? t('dictionary.plural') : ''}
              </span>
            )}
            <span className={styles.entry}>
              <TargetText className={styles.text} text={entry.text} transliteration={entry.transliteration} dialect={entry.dialect} dialectTransliteration={entry.dialectTransliteration} />
              <span className={styles.translation}>{entry.translation}</span>
            </span>
            {(() => {
              // The main form (Khaleeji or MSA) for Arabic; Dutch nouns are said with their article.
              const args = forms.speakArgs({ ...entry, text: spokenForm(entry) });
              return <SpeakerButton text={args.text} lang={args.lang} voice={args.voice} size="sm" />;
            })()}
          </li>
        ))}
      </ul>
      {shown.length < rows.length && (
        <Button variant="ghost" onClick={() => setLimit(limit + 100)}>
          {t('dictionary.more')}
        </Button>
      )}
      {hasArticles && <p className={styles.rules}>{t('dictionary.rules')}</p>}
    </Card>
  );
}
