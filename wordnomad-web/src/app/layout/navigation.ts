import type { FlavourKey } from '@/shared/i18n';
import { paths } from '@/shared/config/paths';

/**
 * The sidebar's entries. `flavourKey` names the page in the language being learned ("Vandaag", "اليوم", see
 * shared/i18n/flavour.ts); `labelKey` is its name in the interface language (common.json → nav.pages).
 * `to` is the page's route (see shared/config/paths.ts).
 */
export interface NavEntry {
  flavourKey: FlavourKey;
  labelKey: 'today' | 'words' | 'practice' | 'pronunciation' | 'listening' | 'conversation' | 'crossword' | 'wordSearch' | 'settings';
  to: string;
}

export const pages: NavEntry[] = [
  { flavourKey: 'nav.today', labelKey: 'today', to: paths.today },
  { flavourKey: 'nav.words', labelKey: 'words', to: paths.words },
  { flavourKey: 'nav.practice', labelKey: 'practice', to: paths.practice },
  { flavourKey: 'nav.pronunciation', labelKey: 'pronunciation', to: paths.pronunciation },
  { flavourKey: 'nav.listening', labelKey: 'listening', to: paths.listening },
  { flavourKey: 'nav.conversation', labelKey: 'conversation', to: paths.conversation },
];

export const games: NavEntry[] = [
  { flavourKey: 'nav.crossword', labelKey: 'crossword', to: paths.crossword },
  { flavourKey: 'nav.wordSearch', labelKey: 'wordSearch', to: paths.wordSearch },
];

/** At the bottom of the sidebar, above the look and theme: settings for this computer (microphone, speakers). */
export const settings: NavEntry = { flavourKey: 'nav.settings', labelKey: 'settings', to: paths.settings };
