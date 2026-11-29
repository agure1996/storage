import type { Schemas } from '@/shared/api/client';

/** A fixed evening, so greetings and "today" are predictable. */
export const NOW = new Date('2026-10-16T20:30:00');

export const catalog: Schemas['LanguageCatalog'] = {
  languages: [
    { code: 'en-GB', name: 'English', flag: 'GB', flagEmoji: '🇬🇧', ttsVoice: 'en-GB-SoniaNeural', speechLocale: 'en-GB', direction: 'LTR', dialects: [] },
    { code: 'nl-NL', name: 'Nederlands', flag: 'NL', flagEmoji: '🇳🇱', ttsVoice: 'nl-NL-FennaNeural', speechLocale: 'nl-NL', direction: 'LTR', dialects: [] },
    {
      code: 'ar-SA',
      name: 'العربية',
      flag: 'SA',
      flagEmoji: '🇸🇦',
      ttsVoice: 'ar-SA-ZariyahNeural',
      speechLocale: 'ar-SA',
      direction: 'RTL',
      dialects: [
        { name: 'Khaleeji', locale: 'ar-AE', flagEmoji: '🇦🇪' },
        { name: 'Egyptian', locale: 'ar-EG', flagEmoji: '🇪🇬' },
      ],
    },
  ],
  pairs: [
    { source: 'en-GB', target: 'nl-NL' },
    { source: 'en-GB', target: 'ar-SA' },
  ],
  defaultPair: { source: 'en-GB', target: 'nl-NL' },
};

export const progress: Schemas['Progress'] = {
  level: 'A1.1',
  levelName: 'First words',
  nextLevel: 'A1.2',
  nextLevelName: 'I can hear it',
  percentToNext: 62,
  knownWords: 213,
  nextRequirements: [
    { label: 'Know 250 words', percent: 85, met: false, value: '213 / 250' },
    { label: 'Dictation words at 70%', percent: 91, met: false, value: '64% over 31 answers' },
  ],
};

function word(id: string, text: string, band: Schemas['WordBand'], currentScore: number, translation: string | null = null): Schemas['Word'] {
  return { id, text, translation, currentScore, band, lastUsedAt: '2026-10-10T10:00:00Z', correctCount: 1, wrongCount: 1 };
}

export const words: Schemas['Word'][] = [
  word('de-rekening', 'de rekening', 'FADING', 31),
  word('eigenlijk', 'eigenlijk', 'FADING', 22, 'actually'),
  word('ophalen', 'ophalen', 'FADING', 34),
  word('misschien', 'misschien', 'FADING', 29),
  word('de-fiets', 'de fiets', 'STRONG', 92, 'bike'),
];

export const stats: Schemas['WordStats'] = { strong: 96, ok: 81, fading: 12, lost: 24, known: 177, total: 213 };

export const attempts: Schemas['Attempt'][] = [
  { id: 1, mode: 'DICTATION', level: 'WORDS', correct: true, attemptedAt: '2026-10-15T19:00:00' },
  { id: 2, mode: 'DICTATION', level: 'WORDS', correct: false, attemptedAt: '2026-10-16T19:00:00' },
];

export const wordBank: Schemas['WordBankEntry'][] = [
  { rank: 1, text: 'de', translation: 'the (de-words)', article: 'NONE' },
  { rank: 2, text: 'huis', translation: 'house', article: 'HET' },
  { rank: 3, text: 'boek', translation: 'book', article: 'HET' },
  { rank: 4, text: 'fiets', translation: 'bike', article: 'DE' },
  { rank: 5, text: 'kinderen', translation: 'children', article: 'PLURAL' },
  { rank: 6, text: 'werken', translation: 'to work', article: 'NONE' },
  { rank: 7, text: 'stad', translation: 'city', article: 'DE' },
  { rank: 8, text: 'water', translation: 'water', article: 'HET' },
];

export const sentences: Schemas['ExampleSentence'][] = [
  { word: 'huis', text: 'Het huis is groot.', translation: 'The house is big.' },
  { word: 'boek', text: 'Ik lees een boek.', translation: 'I am reading a book.' },
  { word: 'stad', text: 'De stad is mooi.', translation: 'The city is beautiful.' },
];

export const pronunciation: Schemas['PronunciationGuide'] = {
  phrases: ['Waar werk je?', 'Heeft u een menu?'],
  verbs: [
    { infinitive: 'zijn', meaning: 'to be', irregular: true },
    { infinitive: 'werken', meaning: 'to work', irregular: false },
  ],
  tenses: [
    { tense: 'PRESENT', note: 'zijn is irregular.', rows: [{ who: 'jij / je', spoken: 'jij', meaning: 'you', forms: ['bent', 'werkt'] }] },
    { tense: 'PAST', note: 'Two forms only.', rows: [{ who: 'jij / je', spoken: 'jij', meaning: 'you', forms: ['was', 'werkte'] }] },
  ],
  vowelGroups: [
    {
      title: 'Fixed combos',
      sounds: [
        { spelling: 'ui', soundsLike: 'Start from "how"', example: 'huis', meaning: 'house', anchor: 'how' },
        { spelling: 'ae', soundsLike: 'Only in old names', example: null, meaning: null },
      ],
    },
  ],
};

const lisaAndTom: Schemas['Speaker'][] = [
  { name: 'Lisa', voice: 'FEMALE' },
  { name: 'Tom', voice: 'MALE' },
];

/** Two A1 dialogues and one A0, so level switching and "a new one" can be tested. */
export const dialogues: Schemas['Dialogue'][] = [
  {
    id: 'a0-kennis',
    level: 'A0',
    title: 'Kennismaken',
    translation: 'Meeting someone',
    speakers: lisaAndTom,
    lines: [{ speaker: 0, text: 'Hallo! Ik ben Lisa.', translation: "Hello! I'm Lisa." }],
    questions: [{ question: 'Who says hello?', options: ['Lisa', 'Tom'], answer: 0 }],
  },
  {
    id: 'a1-cafe',
    level: 'A1',
    title: 'In het café',
    translation: 'At the café',
    speakers: lisaAndTom,
    lines: [
      { speaker: 0, text: 'Wat wil je drinken?', translation: 'What would you like to drink?' },
      { speaker: 1, text: 'Een koffie en de rekening, graag.', translation: 'A coffee and the bill, please.' },
    ],
    questions: [
      { question: 'What does Tom order?', options: ['Tea', 'Coffee', 'Water'], answer: 1 },
      { question: 'What else does he ask for?', options: ['The bill', 'A menu'], answer: 0 },
    ],
  },
  {
    id: 'a1-markt',
    level: 'A1',
    title: 'Op de markt',
    translation: 'At the market',
    speakers: lisaAndTom,
    lines: [{ speaker: 0, text: 'Twee kilo appels, alstublieft.', translation: 'Two kilos of apples, please.' }],
    questions: [{ question: 'How many kilos?', options: ['One', 'Two'], answer: 1 }],
  },
];

export const listeningDrills: Schemas['ListeningDrills'] = {
  vowelPairs: [{ shortWord: 'man', longWord: 'maan', meaning: 'man / moon' }],
  numbers: [
    { value: 1, word: 'een', commonSlip: 'ein', tip: 'Good. ee = "ay".', needsWork: false },
    { value: 7, word: 'zeven', commonSlip: 'seiben', tip: 'Fix: v, not b.', needsWork: true },
  ],
  wordOrder: {
    rules: [{ rule: 'The main verb is always in slot 2.', detail: 'Not word 2, slot 2.' }],
    examples: [
      {
        title: 'Normal sentence',
        translation: 'I moved to England.',
        parts: [
          { text: 'Ik', role: 'SUBJECT' },
          { text: 'verhuisde', role: 'VERB' },
          { text: 'naar Engeland.', role: 'REST' },
        ],
      },
    ],
    tasks: [{ translation: 'Now I live in England.', words: ['Nu', 'woon', 'ik', 'in', 'Engeland.'] }],
  },
};

export const conversationGuide: Schemas['ConversationGuide'] = {
  scenes: [
    {
      id: 'cafe',
      label: 'Café',
      partner: 'Sanne',
      partnerVoice: 'FEMALE',
      place: 'Café De Kade, Delft',
      goal: 'Order a drink and something to eat, then ask for the bill.',
      role: 'Sanne, a friendly waiter at a café in Delft.',
      openingLine: 'Goedemiddag! Wat wilt u drinken?',
      openingTranslation: 'Good afternoon! What would you like to drink?',
    },
    {
      id: 'intro',
      label: 'Jezelf voorstellen',
      partner: 'Jeroen',
      partnerVoice: 'MALE',
      place: 'New neighbour, Rotterdam',
      goal: 'Say your name and where you live.',
      role: 'Jeroen, a new neighbour in Rotterdam.',
      openingLine: 'Hoi! Ik ben Jeroen. Hoe heet jij?',
      openingTranslation: "Hi! I'm Jeroen. What's your name?",
    },
  ],
  styles: [
    { id: 'clear', label: 'Textbook', note: 'Clear, careful Dutch.', rule: 'Speak clear, standard, careful Dutch.', naturalVersion: '', asksEveryTurn: true },
    { id: 'natural', label: 'Natural', note: 'How people really talk.', rule: 'Speak like a real person.', naturalVersion: ', in relaxed everyday spoken style', asksEveryTurn: false },
  ],
  learnerFocus: 'verb-second word order, de vs het',
  profiles: [],
};

export const claudeUsage: Schemas['Usage'] = { month: '2026-10', spentUsd: 0.12, budgetUsd: 5, calls: 3, configured: true };

/** What the fake Claude answers to a marking prompt: one capital slip, and the partner's next line. */
export const markingReply = {
  feedback: {
    score: 4,
    verdict: 'Good, one small slip',
    corrected: 'Ik wil een koffie.',
    natural: 'Een koffie, graag.',
    issues: [{ type: 'capital', wrong: 'ik', right: 'Ik', why: 'Start a sentence with a capital letter.' }],
    good: 'Clear and easy to understand.',
  },
  reply: { nl: 'Prima! Wilt u er iets bij eten?', en: 'Great! Would you like something to eat with it?' },
  ended: false,
};

export const reviewReply = {
  headline: 'A confident café order',
  summary: 'You got your order across. Watch the capitals.',
  goalMet: true,
  level: 'A1',
  strengths: ['Polite and clear', 'Good use of graag'],
  patterns: [{ title: 'Capitals', rule: 'A sentence starts with a capital.', drills: ['Ik wil koffie.', 'Ik heb honger.', 'Ik ben Tom.'] }],
};

export function completion(text: string): Schemas['CompletionResponse'] {
  return { text, model: 'claude-haiku-4-5-20251001', inputTokens: 900, outputTokens: 120, costUsd: 0.0015, monthSpendUsd: 0.1215, monthlyBudgetUsd: 5 };
}

/** What the server answers to a sentence check (Uitspraak): a capital and a full stop, one expression glossed. */
export function sentenceCheck(text: string, model = 'claude-haiku-4-5-20251001'): Schemas['SentenceCheck'] {
  return {
    original: text,
    corrected: 'Ik ben toe aan koffie.',
    changed: text !== 'Ik ben toe aan koffie.',
    reason: 'A sentence starts with a capital and ends with a full stop.',
    translation: "I'm ready for a coffee.",
    words: [{ word: 'toe aan', meaning: 'ready for' }],
    model,
    costUsd: 0.0021,
    monthSpendUsd: 0.1221,
    monthlyBudgetUsd: 5,
  };
}
