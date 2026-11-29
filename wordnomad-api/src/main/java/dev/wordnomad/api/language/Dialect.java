package dev.wordnomad.api.language;

import java.util.Objects;

/**
 * A spoken variety taught next to the standard language, e.g. Gulf Arabic (Khaleeji) or Egyptian Arabic next to
 * Modern Standard Arabic. Course content can then give each word, sentence and dialogue line in both, and the pages
 * show them side by side.
 *
 * @param name   what learners call it, e.g. "Khaleeji"
 * @param locale the locale to speak and hear it with, e.g. "ar-AE"; also how a request picks it. Its country part
 *               gives the dialect's flag.
 */
public record Dialect(String name, String locale) {

    public Dialect {
        Objects.requireNonNull(name, "name");
        Objects.requireNonNull(locale, "locale");
        if (!locale.matches("[a-z]{2,3}-[A-Z]{2}")) {
            throw new IllegalArgumentException("dialect locale must be a language and a country, such as ar-EG, got " + locale);
        }
    }

    /** The flag of the locale's country: ar-AE → 🇦🇪, ar-EG → 🇪🇬. */
    public String flagEmoji() {
        return FlagEmoji.of(locale.substring(locale.indexOf('-') + 1));
    }
}
