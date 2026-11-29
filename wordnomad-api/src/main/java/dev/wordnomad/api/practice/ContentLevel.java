package dev.wordnomad.api.practice;

import java.util.Locale;
import java.util.Optional;

/** What was practised: single words, sentences, or a dialogue at a CEFR level. */
public enum ContentLevel {
    WORDS("words"),
    SENTENCES("sentences"),
    A0("A0"),
    A1("A1"),
    A2("A2");

    private final String code;

    ContentLevel(String code) {
        this.code = code;
    }

    /** The code the study pages use, e.g. "words" or "A1". */
    public String code() {
        return code;
    }

    public static Optional<ContentLevel> fromCode(String code) {
        if (code == null) {
            return Optional.empty();
        }
        String wanted = code.trim().toUpperCase(Locale.ROOT);
        for (ContentLevel level : values()) {
            if (level.name().equals(wanted)) {
                return Optional.of(level);
            }
        }
        return Optional.empty();
    }
}
