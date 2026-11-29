/**
 * Target-language flavour: the few words the interface shows in the language you're learning, on purpose, so you see
 * them every day: page names in the sidebar, page titles, the greeting, some card titles. "Woordenboek" when you
 * learn Dutch, "القاموس" when you learn Arabic. The rest of the interface is in your own language (see locales/).
 *
 * Keyed by the language's first part (nl, ar). A language without flavour shows the interface text instead.
 */
export type FlavourKey =
  | 'nav.today'
  | 'nav.words'
  | 'nav.practice'
  | 'nav.pronunciation'
  | 'nav.listening'
  | 'nav.conversation'
  | 'nav.crossword'
  | 'nav.wordSearch'
  | 'nav.games'
  | 'nav.settings'
  | 'greeting.morning'
  | 'greeting.afternoon'
  | 'greeting.evening'
  | 'words.review'
  | 'words.dictionary'
  | 'practice.DICTATION'
  | 'practice.COMPREHENSION'
  | 'practice.SPEAKING'
  | 'conversation.title'
  | 'crossword.solved'
  | 'crossword.across'
  | 'crossword.down'
  | 'wordSearch.find'
  | 'wordSearch.found'
  | HolidayKey;

/** Holiday greetings (see shared/lib/moods.ts): each course has only its own country's. */
type HolidayKey = 'holiday.koningsdag' | 'holiday.sinterklaas' | 'holiday.oudjaar' | 'holiday.ramadan' | 'holiday.eid';
type Flavours = Record<Exclude<FlavourKey, HolidayKey>, string> & Partial<Record<HolidayKey, string>>;

const nl: Flavours = {
  'nav.today': 'Vandaag',
  'nav.words': 'Woorden',
  'nav.practice': 'Oefenen',
  'nav.pronunciation': 'Uitspraak',
  'nav.listening': 'Luisteren',
  'nav.conversation': 'Gesprek',
  'nav.crossword': 'Kruiswoord',
  'nav.wordSearch': 'Woordzoeker',
  'nav.games': 'Spellen',
  'nav.settings': 'Instellingen',
  'greeting.morning': 'Goedemorgen',
  'greeting.afternoon': 'Goedemiddag',
  'greeting.evening': 'Goedenavond',
  'words.review': 'Vandaag',
  'words.dictionary': 'Woordenboek',
  'practice.DICTATION': 'Dictee',
  'practice.COMPREHENSION': 'Begrijpen',
  'practice.SPEAKING': 'Spreken',
  'conversation.title': 'Gesprekspartner',
  'crossword.solved': 'Opgelost',
  'crossword.across': 'Horizontaal',
  'crossword.down': 'Verticaal',
  'wordSearch.find': 'Zoek deze woorden',
  'wordSearch.found': 'Gevonden',
  'holiday.koningsdag': 'Fijne Koningsdag',
  'holiday.sinterklaas': 'Fijne pakjesavond',
  'holiday.oudjaar': 'Gelukkig nieuwjaar',
};

const ar: Flavours = {
  'nav.today': 'اليوم',
  'nav.words': 'الكلمات',
  'nav.practice': 'تدريب',
  'nav.pronunciation': 'النطق',
  'nav.listening': 'الاستماع',
  'nav.conversation': 'محادثة',
  'nav.crossword': 'كلمات متقاطعة',
  'nav.wordSearch': 'البحث عن الكلمات',
  'nav.games': 'ألعاب',
  'nav.settings': 'الإعدادات',
  'greeting.morning': 'صباح الخير',
  'greeting.afternoon': 'مساء الخير',
  'greeting.evening': 'مساء الخير',
  'words.review': 'اليوم',
  'words.dictionary': 'القاموس',
  'practice.DICTATION': 'إملاء',
  'practice.COMPREHENSION': 'فهم',
  'practice.SPEAKING': 'تحدّث',
  'conversation.title': 'شريك المحادثة',
  'crossword.solved': 'حُلّت',
  'crossword.across': 'أفقي',
  'crossword.down': 'عمودي',
  'wordSearch.find': 'ابحث عن هذه الكلمات',
  'wordSearch.found': 'وجدتها',
  'holiday.ramadan': 'رمضان كريم',
  'holiday.eid': 'عيد مبارك',
};

const FLAVOUR: Record<string, Partial<Record<FlavourKey, string>>> = { nl, ar };

/** The flavour word for a target language, or undefined when that language has none. */
export function flavourText(targetCode: string, key: FlavourKey): string | undefined {
  return FLAVOUR[targetCode.split('-')[0] ?? '']?.[key];
}

/** Pages whose subtitle can be shown in the language being learnt (with the interface language's line under it). */
export type SubtitleKey = 'words' | 'practice' | 'pronunciation' | 'listening' | 'conversation' | 'crossword' | 'wordSearch' | 'settings';

/**
 * Page subtitles in the language being learnt. Only Arabic so far: its page titles are Arabic and right to left, so an
 * Arabic line under them reads naturally, and it is more Arabic to read every day. Other languages keep the
 * interface-language subtitle.
 */
const SUBTITLES: Record<string, Partial<Record<SubtitleKey, string>>> = {
  ar: {
    words: 'عَشْرُ كَلِمَاتٍ كُلَّ يَوْمٍ. الْكَلِمَاتُ الَّتِي لَا تَسْتَخْدِمُهَا تَضْعُفُ، فَتَعُودُ إِلَيْكَ أَضْعَفُهَا أَوَّلًا.',
    practice: 'ثَلَاثُ طُرُقٍ لِلتَّدْرِيبِ: اكْتُبْ مَا تَسْمَعُ، وَافْهَمْ مَا تَسْمَعُ، وَقُلْهُ بِنَفْسِكَ.',
    pronunciation: 'اكْتُبْ أَيَّ شَيْءٍ وَاسْمَعْهُ بِصَوْتٍ عَرَبِيٍّ، ثُمَّ قُلْهُ بِنَفْسِكَ وَانْظُرْ كَمِ اقْتَرَبْتَ.',
    listening: 'حِوَارَاتٌ جَدِيدَةٌ عَلَى مُسْتَوَاكَ. اسْتَمِعْ أَوَّلًا، وَأَجِبْ عَنِ الْأَسْئِلَةِ، ثُمَّ اقْرَأْ وَكَرِّرْ.',
    conversation: 'مُحَادَثَاتٌ قَصِيرَةٌ لَهَا هَدَفٌ. كُلُّ رِسَالَةٍ تُصَحَّحُ، وَفِي النِّهَايَةِ تَحْصُلُ عَلَى مُرَاجَعَةٍ كَامِلَةٍ.',
    crossword: 'اكْتُبِ الْكَلِمَةَ الْعَرَبِيَّةَ لِكُلِّ تَلْمِيحٍ بِالْإِنْجِلِيزِيَّةِ. لُغْزٌ جَدِيدٌ كُلَّ مَرَّةٍ.',
    wordSearch: 'ابْحَثْ عَنِ الْكَلِمَاتِ الْعَرَبِيَّةِ بَيْنَ الْحُرُوفِ. اسْحَبْ مِنْ أَوَّلِ حَرْفٍ إِلَى آخِرِهِ، أَوِ اضْغَطْ عَلَى الْأَوَّلِ ثُمَّ الْأَخِيرِ.',
    settings: 'الْمِيكْرُوفُونُ وَالسَّمَّاعَاتُ عَلَى هَذَا الْجِهَازِ.',
  },
};

/** A page subtitle in the language being learnt, or undefined when there is none. */
export function subtitleText(targetCode: string, key: SubtitleKey): string | undefined {
  return SUBTITLES[targetCode.split('-')[0] ?? '']?.[key];
}

