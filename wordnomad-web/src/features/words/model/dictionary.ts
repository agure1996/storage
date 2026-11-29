import type { Schemas } from '@/shared/api/client';
import { looseArabic } from '@/shared/lib/arabicScript';

export type WordBankEntry = Schemas['WordBankEntry'];
export type DictionaryFilter = 'nouns' | 'DE' | 'HET' | 'PLURAL' | 'all';

/** How the word is said with its article: "het boek", plurals with "de", other words as they are. */
export function spokenForm(entry: WordBankEntry): string {
  switch (entry.article) {
    case 'DE':
      return `de ${entry.text}`;
    case 'HET':
      return `het ${entry.text}`;
    case 'PLURAL':
      return `de ${entry.text}`;
    default:
      return entry.text;
  }
}

/**
 * For searching: lowercase, no accents, no Arabic vowel marks, no ʿ/ʾ. So "kitab" finds kitāb, "كتاب" finds كِتَاب,
 * and "een" finds één.
 */
export function searchForm(text: string): string {
  return looseArabic(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ʿʾ]/g, '');
}

/**
 * Lower is a better match: exact word, then starts-with, then a whole English word, then contains.
 * The word, its dialect form and both transliterations all count as "the word".
 */
function matchScore(entry: WordBankEntry, query: string): number {
  const forms = [entry.text, entry.dialect, entry.transliteration, entry.dialectTransliteration]
    .filter((f): f is string => !!f)
    .map(searchForm);
  const meaning = entry.translation.toLowerCase();
  if (forms.some((f) => f === query)) return 0;
  if (forms.some((f) => f.startsWith(query))) return 1;
  if (meaning.split(/[ /(),]+/).includes(query)) return 2;
  if (forms.some((f) => f.includes(query))) return 3;
  if (meaning.includes(query)) return 4;
  return 9;
}

/**
 * The dictionary list: filtered by kind, then (when searching) by how well each word matches.
 * Searching always looks at every word, even with the default "Nouns" filter on.
 */
export function searchDictionary(entries: WordBankEntry[], filter: DictionaryFilter, rawQuery: string): WordBankEntry[] {
  const query = searchForm(rawQuery.trim());
  const effective = query && filter === 'nouns' ? 'all' : filter;
  const kept = entries.filter((e) => effective === 'all' || (effective === 'nouns' ? e.article !== 'NONE' : e.article === effective));
  if (!query) {
    return kept;
  }
  return kept
    .map((entry) => ({ entry, score: matchScore(entry, query) }))
    .filter((m) => m.score < 9)
    .sort((a, b) => a.score - b.score || a.entry.rank - b.entry.rank)
    .map((m) => m.entry);
}

/**
 * For a word that isn't in the list: Dutch compounds take the article of their last part
 * (het boek → het kookboek), so find the longest known noun the query ends with.
 */
export function guessArticle(entries: WordBankEntry[], rawQuery: string): WordBankEntry | null {
  const query = rawQuery.trim().toLowerCase();
  if (!query || !/^[a-zà-ÿ]+$/.test(query) || entries.some((e) => e.text.toLowerCase() === query)) {
    return null;
  }
  const endings = entries
    .filter((e) => (e.article === 'DE' || e.article === 'HET') && e.text.length >= 3 && query.length > e.text.length && query.endsWith(e.text.toLowerCase()))
    .sort((a, b) => b.text.length - a.text.length);
  return endings[0] ?? null;
}
