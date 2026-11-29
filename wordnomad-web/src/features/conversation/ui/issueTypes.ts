import styles from './Issues.module.css';

/** Mistake types grouped by colour: grammar red, spelling amber, word choice and sound blue, the rest quiet. */
const TONE: Record<string, string | undefined> = {
  'word order': styles.grammar,
  verb: styles.grammar,
  spelling: styles.spelling,
  'de/het': styles.spelling,
  gender: styles.grammar,
  'word choice': styles.choice,
  english: styles.english,
  pronunciation: styles.sound,
};

export function toneOf(type: string): string {
  return TONE[type] ?? styles.quiet ?? '';
}

/** The i18n key for a mistake type; unknown types show as "Other". */
export function typeKey(type: string): 'wordOrder' | 'verb' | 'spelling' | 'deHet' | 'gender' | 'wordChoice' | 'english' | 'pronunciation' | 'capital' | 'other' {
  const keys = { 'word order': 'wordOrder', verb: 'verb', spelling: 'spelling', 'de/het': 'deHet', gender: 'gender', 'word choice': 'wordChoice', english: 'english', pronunciation: 'pronunciation', capital: 'capital' } as const;
  return keys[type as keyof typeof keys] ?? 'other';
}
