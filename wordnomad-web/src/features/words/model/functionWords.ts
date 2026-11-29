/**
 * Function words new learners already meet everywhere; teaching them as "new words" wastes a card.
 * Kept per target language. A language without a list simply skips none.
 */
const FUNCTION_WORDS: Record<string, ReadonlySet<string>> = {
  'nl-NL': new Set(
    'de van het een en in is op ik dat voor je te met niet zijn die als er maar om aan hij ook ze door naar uit bij dan dit was we wat heeft of over nog deze hebben kan al geen mijn wel tot wordt heb worden nu haar ben kunnen me moet hoe na ons werd zich zou mij had hun zal jij moeten wij daar toch mee zij ga waren hem jullie af toe ten ter der men hen uw elk ieder iedere welke welk dus want'.split(' '),
  ),
};

/** True for "de", "van", "het"…: too common to be worth teaching or hiding in a puzzle. */
export function isFunctionWord(targetLanguage: string, text: string): boolean {
  return FUNCTION_WORDS[targetLanguage]?.has(text) ?? false;
}
