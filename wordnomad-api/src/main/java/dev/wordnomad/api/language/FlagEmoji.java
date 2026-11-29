package dev.wordnomad.api.language;

/**
 * Turns a country code into its flag emoji: each letter becomes its regional indicator symbol (N → 🇳, L → 🇱), and
 * the two together show as the flag 🇳🇱. So a language or dialect only ever needs its country code.
 */
final class FlagEmoji {

    /** 🇦, the regional indicator symbol for A; the other letters follow in order. */
    private static final int REGIONAL_INDICATOR_A = 0x1F1E6;

    private FlagEmoji() {
    }

    /** True for a two-letter country code in capitals, e.g. "NL". */
    static boolean isCountryCode(String code) {
        return code != null && code.matches("[A-Z]{2}");
    }

    /** The flag for a two-letter country code, e.g. "NL" → 🇳🇱. */
    static String of(String countryCode) {
        if (!isCountryCode(countryCode)) {
            throw new IllegalArgumentException("not a two-letter country code: " + countryCode);
        }
        StringBuilder emoji = new StringBuilder();
        countryCode.chars().forEach(letter -> emoji.appendCodePoint(REGIONAL_INDICATOR_A + letter - 'A'));
        return emoji.toString();
    }
}
