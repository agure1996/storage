export interface DiffPart {
  text: string;
  change: 'same' | 'removed' | 'added';
}

const loosely = (word: string) => word.toLowerCase().replace(/[.,!?;:]/g, '');
const exactly = (word: string) => word;

/**
 * What changed between what you wrote and the correction, word by word (longest common subsequence).
 * By default case and punctuation don't count as a change (a voice note's come from the recogniser) and the corrected
 * word is shown; with `exact`, for typed text, they do.
 */
export function diffWords(original: string, corrected: string, { exact = false }: { exact?: boolean } = {}): DiffPart[] {
  const key = exact ? exactly : loosely;
  const a = original.split(/\s+/).filter(Boolean);
  const b = corrected.split(/\s+/).filter(Boolean);
  const lcs = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i]![j] = key(a[i]!) === key(b[j]!) ? lcs[i + 1]![j + 1]! + 1 : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!);
    }
  }
  const out: DiffPart[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (key(a[i]!) === key(b[j]!)) {
      out.push({ text: b[j]!, change: 'same' });
      i++;
      j++;
    } else if (lcs[i + 1]![j]! >= lcs[i]![j + 1]!) {
      out.push({ text: a[i++]!, change: 'removed' });
    } else {
      out.push({ text: b[j++]!, change: 'added' });
    }
  }
  while (i < a.length) out.push({ text: a[i++]!, change: 'removed' });
  while (j < b.length) out.push({ text: b[j++]!, change: 'added' });
  return out;
}

const loose = (text: string) => text.toLowerCase().replace(/[.,!?;:'"]/g, '').replace(/\s+/g, ' ').trim();

/**
 * Whether the correction changed anything worth showing. A voice note's capitals and punctuation come from the
 * recogniser, not from you, so they are ignored there.
 */
export function correctionChanged(original: string, corrected: string, spoken: boolean): boolean {
  if (!corrected) return false;
  return spoken ? loose(corrected) !== loose(original) : corrected.trim() !== original.trim();
}
