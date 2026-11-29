package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;
import static dev.wordnomad.api.content.ContentChecks.nullOrText;

/**
 * One thing said in a dialogue.
 *
 * @param speaker                0 or 1: who says it (an index into {@link Dialogue#speakers()})
 * @param text                   what is said (the standard form)
 * @param translation            its meaning in the source language
 * @param transliteration        how {@code text} sounds in Latin letters, or null
 * @param dialect                the same line in the dialect, or null
 * @param dialectTransliteration how {@code dialect} sounds in Latin letters, or null
 */
public record DialogueLine(int speaker, String text, String translation,
                           String transliteration, String dialect, String dialectTransliteration) {

    public DialogueLine {
        if (speaker != 0 && speaker != 1) {
            throw new IllegalArgumentException("speaker must be 0 or 1, got " + speaker);
        }
        notBlank(text, "text");
        notBlank(translation, "translation");
        nullOrText(transliteration, "transliteration");
        nullOrText(dialect, "dialect");
        nullOrText(dialectTransliteration, "dialectTransliteration");
    }
}
