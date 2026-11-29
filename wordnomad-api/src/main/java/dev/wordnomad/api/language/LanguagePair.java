package dev.wordnomad.api.language;

import java.util.Objects;

/**
 * What a learner studies: {@code source} is the language they already speak, {@code target} the one they learn.
 * All progress (words, answers, conversations) is stored per pair.
 * <p>
 * Controllers get a pair from {@link LanguageCatalog#require}, which also checks the server supports it.
 */
public record LanguagePair(LanguageCode source, LanguageCode target) {

    public LanguagePair {
        Objects.requireNonNull(source, "source");
        Objects.requireNonNull(target, "target");
        if (source.equals(target)) {
            throw new IllegalArgumentException("A language pair needs two different languages, got " + source + " twice.");
        }
    }

    public static LanguagePair of(String source, String target) {
        return new LanguagePair(LanguageCode.of(source), LanguageCode.of(target));
    }

    @Override
    public String toString() {
        return source + " → " + target;
    }
}
