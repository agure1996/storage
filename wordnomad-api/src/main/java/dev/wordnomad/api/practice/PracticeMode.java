package dev.wordnomad.api.practice;

import java.util.Locale;

/** Which kind of exercise an answer came from. Language-neutral: the same modes exist for every language. */
public enum PracticeMode {
    /** Hear the target language, type it. */
    DICTATION,
    /** Hear the target language, type what it means. */
    COMPREHENSION,
    /** Say it aloud (speech recognition checks it). */
    SPEAKING,
    /** Answer questions about a dialogue you heard. */
    LISTENING;

    /** Lower-case name for labels, e.g. "dictation". */
    public String label() {
        return name().toLowerCase(Locale.ROOT);
    }
}
