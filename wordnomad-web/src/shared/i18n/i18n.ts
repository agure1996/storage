import i18n, { type Resource } from 'i18next';
import resourcesToBackend from 'i18next-resources-to-backend';
import { initReactI18next } from 'react-i18next';

/**
 * Interface text (button labels, headings, messages) lives in JSON files, one folder per interface language and
 * one file per feature: shared/i18n/locales/{language}/{namespace}.json.
 *
 * The interface language is the language you already speak: the pair's *source* (see LanguageProvider).
 * Course content (words, dialogues) is not interface text; it comes from the backend.
 */
export const FALLBACK_LANGUAGE = 'en-GB';
export const NAMESPACES = ['common', 'conversation', 'crossword', 'listening', 'practice', 'pronunciation', 'settings', 'today', 'wordSearch', 'words'] as const;
export type Namespace = (typeof NAMESPACES)[number];

/**
 * Starts i18next. In the app, each namespace's JSON is loaded on first use (a separate small download);
 * tests pass `resources` so everything is there synchronously.
 */
export function setupI18n(resources?: Resource) {
  if (!resources) {
    i18n.use(resourcesToBackend((language: string, namespace: string) => import(`./locales/${language}/${namespace}.json`)));
  }
  return i18n.use(initReactI18next).init({
    lng: FALLBACK_LANGUAGE,
    fallbackLng: FALLBACK_LANGUAGE,
    ns: ['common'],
    defaultNS: 'common',
    resources,
    interpolation: { escapeValue: false }, // React already escapes
    returnNull: false,
  });
}

/** Interface languages that have translations: one folder per language under ./locales. */
export const UI_LANGUAGES: string[] = Object.keys(import.meta.glob('./locales/*/common.json')).map((path) => path.split('/')[2] ?? '');

/** The interface language for someone who speaks `code`: theirs if translated, otherwise the fallback. */
export function uiLanguageFor(code: string): string {
  return UI_LANGUAGES.includes(code) ? code : FALLBACK_LANGUAGE;
}

export { i18n };
