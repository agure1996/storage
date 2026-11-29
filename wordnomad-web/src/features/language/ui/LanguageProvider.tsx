import { useQuery } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { i18n, uiLanguageFor } from '@/shared/i18n';
import { api, unwrap, type Schemas } from '@/shared/api/client';
import { ErrorState } from '@/shared/ui';
import { readLocal, writeLocal } from '@/shared/lib/storage';
import { choosePair } from '../model/choosePair';

type Pair = Schemas['LanguagePair'];
type Language = Schemas['Language'];

interface LanguageContextValue {
  catalog: Schemas['LanguageCatalog'];
  /** The pair being studied right now. Every progress call is made for this pair. */
  pair: Pair;
  /** The language being learned, with its voice and speech-recognition locale. */
  target: Language;
  setPair: (pair: Pair) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = 'wordnomad.pair';

export function LanguageProvider({ children }: { children: ReactNode }) {
  const query = useQuery({ queryKey: ['languages'], queryFn: () => unwrap(api.GET('/api/languages')) });
  const [chosen, setChosen] = useState<Pair | null>(null);

  const setPair = useCallback((pair: Pair) => {
    writeLocal(STORAGE_KEY, `${pair.source}>${pair.target}`);
    setChosen(pair);
  }, []);

  const value = useMemo<LanguageContextValue | null>(() => {
    if (!query.data) {
      return null;
    }
    const catalog = query.data;
    const pair = chosen ?? choosePair(catalog, readLocal(STORAGE_KEY));
    const target = catalog.languages.find((l) => l.code === pair.target);
    if (!target) {
      return null;
    }
    return { catalog, pair, target, setPair };
  }, [query.data, chosen, setPair]);

  // The interface speaks the language you already know, your mother tongue: the pair's source (English until other
  // interface languages exist). Its direction is the page's direction: an Arabic speaker gets a right-to-left app,
  // whatever the course. Course text never sets the page's direction; it is isolated where it appears (<bdi lang>).
  const source = value?.pair.source;
  useEffect(() => {
    if (source) {
      const ui = uiLanguageFor(source);
      void i18n.changeLanguage(ui);
      document.documentElement.lang = ui;
      document.documentElement.dir = i18n.dir(ui);
    }
  }, [source]);

  if (query.isError) {
    return (
      <div style={{ padding: 'var(--space-8)' }}>
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      </div>
    );
  }
  if (!value) {
    return <LoadingLanguages />;
  }
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const value = useContext(LanguageContext);
  if (!value) {
    throw new Error('useLanguage must be used inside <LanguageProvider>');
  }
  return value;
}

/**
 * The current pair as path parameters and as a query-key prefix. Every server call for progress or content uses it,
 * so switching language loads that language's data (the pair is part of every cache key).
 */
export function usePairPath() {
  const { pair } = useLanguage();
  return { path: { source: pair.source, target: pair.target }, key: [pair.source, pair.target] as const };
}

function LoadingLanguages() {
  const { t } = useTranslation();
  return <p style={{ padding: 'var(--space-8)', color: 'var(--muted)' }}>{t('loading.languages')}</p>;
}
