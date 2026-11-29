import { describe, expect, it } from 'vitest';
import { hasArabic, looseArabic, spokenArabic, stripHarakat } from './arabicScript';

describe('arabicScript', () => {
  it('removes vowel marks and keeps the letters', () => {
    expect(stripHarakat('كِتَابٌ')).toBe('كتاب');
    expect(stripHarakat('مَرْحَبًا، كَيْفَ حَالُكَ؟')).toBe('مرحبا، كيف حالك؟');
    expect(stripHarakat('fiets')).toBe('fiets');
  });

  it('treats the hamza forms of alef as plain alef for comparing', () => {
    expect(looseArabic('أُرِيدُ')).toBe(looseArabic('اريد'));
    expect(looseArabic('إِلَى')).toBe('الى');
  });

  it('knows Arabic letters from Latin ones', () => {
    expect(hasArabic('شُكْرًا')).toBe(true);
    expect(hasArabic('shukran')).toBe(false);
  });

  it('reads MSA aloud without case endings, as the course transliterates it', () => {
    // tanween on tā' marbūṭa, which text-to-speech garbles ("sayyārata-tin")
    expect(spokenArabic('هَلْ فِيهَا مَوْقِفُ سَيَّارَةٍ؟')).toBe('هَلْ فِيهَا مَوْقِفُ سَيَّارَة؟');
    expect(spokenArabic('أُرِيدُ قَهْوَةً مِنْ فَضْلِكَ.')).toBe('أُرِيدُ قَهْوَة مِنْ فَضْلِكَ.');
    expect(spokenArabic('السُّوقُ قَرِيبٌ، هُنَاكَ عَلَى الْيَمِينِ.')).toBe('السُّوق قَرِيب، هُنَاكَ عَلَى الْيَمِين.');
    expect(spokenArabic('الْحَمْدُ لِلّٰهِ')).toBe('الْحَمْد لِلّٰه');
    expect(spokenArabic('الْحَيُّ هَادِئٌ.')).toBe('الْحَيّ هَادِئ.');
  });

  it('leaves -an to the voice, and keeps the endings it cannot safely drop', () => {
    // written with ً, the voice said "jiddatan"
    expect(spokenArabic('شُكْرًا كَثِيرًا، جِدًّا')).toBe('شُكْرا كَثِيرا، جِدّا');
    expect(spokenArabic('أَنْتَ وَأَنْتِ')).toBe('أَنْتَ وَأَنْتِ');
    expect(spokenArabic('شلونك؟')).toBe('شلونك؟');
    expect(spokenArabic('de fiets')).toBe('de fiets');
  });

  it('keeps a short opening word in the flow of the phrase, so the voice does not swallow it', () => {
    expect(spokenArabic('وفي عائلة كويسة هناك؟ طب، الكشري بتاعك جاهز')).toBe('وفي عائلة كويسة هناك؟ طب الكشري بتاعك جاهز');
    expect(spokenArabic('لا، شكرا')).toBe('لا شكرا');
    // a longer word keeps its comma: it is long enough to be said on its own
    expect(spokenArabic('ياااه، عمّان حلوة أوي!')).toBe('ياااه، عمّان حلوة أوي!');
    // only at the start of a sentence
    expect(spokenArabic('أنا من هنا، طب')).toBe('أنا من هنا، طب');
  });
});
