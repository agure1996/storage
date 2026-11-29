import type { Schemas } from '@/shared/api/client';

/** A tracked word without its article or hint brackets: "de fiets (bike)" → "fiets". Matches word-bank text. */
export function bareWord(text: string): string {
  return text.toLowerCase().replace(/\(.*\)/, '').replace(/^(de|het|een) /, '').trim();
}

/** How a word-bank entry is written as a tracked word: nouns get their article ("het boek", "de kinderen"). */
export function withArticle(entry: Pick<Schemas['WordBankEntry'], 'text' | 'article'>): string {
  const article = entry.article === 'DE' || entry.article === 'PLURAL' ? 'de ' : entry.article === 'HET' ? 'het ' : '';
  return article + entry.text;
}
