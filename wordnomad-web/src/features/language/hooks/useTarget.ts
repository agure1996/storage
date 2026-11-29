import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { flavourText, languageName, type FlavourKey } from '@/shared/i18n';
import { useLanguage } from '../ui/LanguageProvider';
import { useScriptPrefs } from './useScriptPrefs';

export interface Flavour {
  text: string;
  /** The target language's code when the text is in it, so screen readers and the RTL styles pick it up. */
  lang: string | undefined;
}

/**
 * Everything the pages need to know about the language being learned, beyond its code:
 * its name in the interface language ("Dutch", "Arabic"), whether it's written right to left, its dialects and the one
 * the learner chose (see ScriptSettings), and the flavour words (page names, greetings) in that language.
 */
export function useTarget() {
  const { target } = useLanguage();
  const { i18n } = useTranslation();
  const [{ dialectLocale }] = useScriptPrefs();
  const dialects = target.dialects ?? [];

  const flavour = useCallback(
    (key: FlavourKey, fallback: string): Flavour => {
      const text = flavourText(target.code, key);
      return text ? { text, lang: target.code } : { text: fallback, lang: undefined };
    },
    [target.code],
  );

  /** The same title as FlavourTitle shows, as plain text, for an accessible name: "Woordenboek (Dictionary)". */
  const flavourLabel = useCallback(
    (key: FlavourKey, meaning: string, gloss = true): string => {
      const text = flavourText(target.code, key);
      if (!text) return meaning;
      return gloss ? `${text} (${meaning})` : text;
    },
    [target.code],
  );

  return {
    code: target.code,
    /** In the interface language: "Dutch", "Arabic". */
    name: languageName(target.code, i18n.language),
    rtl: target.direction === 'RTL',
    /** Every dialect it is taught with, the default first; empty for none. */
    dialects,
    /** The dialect the learner chose (or the default), or null for a language taught without one. */
    dialect: dialects.find((d) => d.locale === dialectLocale) ?? dialects[0] ?? null,
    flavour,
    flavourLabel,
  };
}

export type Target = ReturnType<typeof useTarget>;
