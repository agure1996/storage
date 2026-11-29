import { useCallback } from 'react';
import { looseArabic } from '@/shared/lib/arabicScript';
import type { BothForms } from '../model/mainForm';
import { useMainForm } from './useMainForm';
import { useTarget } from './useTarget';

/**
 * The letters a word puzzle (crossword, word search) uses for a word: for Arabic, the learner's main form (Khaleeji
 * or MSA) without vowel marks and with every alif written plain (أ إ آ → ا), one letter per square, as Arabic
 * crosswords do; for other languages the text as it is. Also says whether the puzzle reads right to left.
 */
export function useGridText() {
  const target = useTarget();
  const forms = useMainForm();
  const arabic = target.code.toLowerCase().startsWith('ar');
  const gridText = useCallback((word: BothForms) => (arabic ? looseArabic(forms.pick(word).text) : word.text), [arabic, forms]);
  /** A typed or tapped letter as the grid stores it (أ → ا), or null when it isn't a letter of this alphabet. */
  const gridLetter = useCallback(
    (key: string): string | null => {
      if (arabic) {
        const letter = looseArabic(key);
        return /^[\u0621-\u063F\u0641-\u064A]$/.test(letter) ? letter : null;
      }
      return /^[a-zA-Z]$/.test(key) ? key.toLowerCase() : null;
    },
    [arabic],
  );
  return { gridText, gridLetter, rtl: target.rtl, arabic };
}
