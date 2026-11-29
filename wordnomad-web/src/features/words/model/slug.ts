/**
 * A word's id: lowercase, accents removed, anything else becomes "-". "de fiets" → "de-fiets", "één" → "een".
 * The same rule the classic pages used, so a word added here and one added there get the same id.
 *
 * Words in other scripts (Arabic) have no Latin letters to keep, so their id is "w-" plus a short hash of the word
 * without vowel marks: the same word always gets the same id, with or without its marks.
 */
import { stripHarakat } from '@/shared/lib/arabicScript';

export function slug(text: string): string {
  const latin = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return latin || `w-${hash(stripHarakat(text.normalize('NFC')).trim())}`;
}

/** FNV-1a: a small, fast hash. Base 36 keeps the id to the letters and digits the server accepts. */
function hash(text: string): string {
  let h = 0x811c9dc5;
  for (const ch of text) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}
