package dev.wordnomad.api.language;

import java.util.List;
import java.util.Optional;

/**
 * One language the app can teach or teach from, with what the pages need to speak and hear it.
 *
 * @param name         the language's own name, e.g. "Nederlands"
 * @param flag         ISO country code (two capital letters) for the flag only (a flag is a country, not a language)
 * @param ttsVoice     text-to-speech voice, e.g. "nl-NL-FennaNeural"
 * @param speechLocale locale for speech recognition, e.g. "nl-NL"
 * @param direction    which way it is written; the pages lay out its text right to left when RTL
 * @param dialects     spoken varieties taught alongside it, the default first (Arabic: Khaleeji, then Egyptian);
 *                     empty for none
 */
public record Language(LanguageCode code, String name, String flag, String ttsVoice, String speechLocale,
                       TextDirection direction, List<Dialect> dialects) {

    public Language {
        if (!FlagEmoji.isCountryCode(flag)) {
            throw new IllegalArgumentException("flag must be a two-letter country code such as NL, got " + flag);
        }
        dialects = dialects == null ? List.of() : List.copyOf(dialects);
    }

    /**
     * The flag as an emoji, made from the country code: each letter becomes its regional indicator symbol
     * (N → 🇳, L → 🇱), which together show as the flag 🇳🇱. So a new language needs only its country code.
     */
    public String flagEmoji() {
        return FlagEmoji.of(flag);
    }

    /** The dialect taught with this locale, e.g. Egyptian for "ar-EG". */
    public Optional<Dialect> dialect(String locale) {
        return dialects.stream().filter(d -> d.locale().equals(locale)).findFirst();
    }

    /** The dialect shown until the learner picks another, the first one listed; empty for a language without. */
    public Optional<Dialect> defaultDialect() {
        return dialects.stream().findFirst();
    }
}
