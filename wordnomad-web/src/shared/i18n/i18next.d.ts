import 'i18next';
import type common from './locales/en-GB/common.json';
import type conversation from './locales/en-GB/conversation.json';
import type crossword from './locales/en-GB/crossword.json';
import type listening from './locales/en-GB/listening.json';
import type practice from './locales/en-GB/practice.json';
import type pronunciation from './locales/en-GB/pronunciation.json';
import type settings from './locales/en-GB/settings.json';
import type today from './locales/en-GB/today.json';
import type wordSearch from './locales/en-GB/wordSearch.json';
import type words from './locales/en-GB/words.json';

/**
 * Makes translation keys type-checked: t('nav.today') compiles, t('nav.tody') does not.
 * en-GB is the reference language; every other language must have the same keys.
 */
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: { common: typeof common; conversation: typeof conversation; crossword: typeof crossword; listening: typeof listening; practice: typeof practice; pronunciation: typeof pronunciation; settings: typeof settings; today: typeof today; wordSearch: typeof wordSearch; words: typeof words };
  }
}
