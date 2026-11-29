/**
 * A language's name in the interface language: languageName('nl-NL', 'en-GB') → "Dutch", ('ar-SA', 'en-GB') → "Arabic".
 * Comes from the browser (Intl.DisplayNames), so it needs no translation files. Falls back to the code.
 */
export function languageName(code: string, uiLanguage: string): string {
  try {
    return new Intl.DisplayNames([uiLanguage], { type: 'language' }).of(code.split('-')[0] ?? code) ?? code;
  } catch {
    return code;
  }
}
