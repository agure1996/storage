package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;
import static dev.wordnomad.api.content.ContentChecks.nullOrText;

import java.util.Objects;

/**
 * One word of the word bank: the target-language word without its article, its meaning, and how common it is.
 * For a language taught with a dialect (Arabic with Khaleeji), {@code text} is the standard form and
 * {@code dialect} the spoken one.
 *
 * @param rank                   1 for the most common word
 * @param text                   the word in the target language, e.g. {@code fiets} or {@code كِتَاب}
 * @param translation            its meaning in the source language, e.g. {@code bike}
 * @param article                the article it takes, if it is a noun ({@code NONE} for languages without them)
 * @param transliteration        how {@code text} sounds in Latin letters, for scripts the learner may not read yet; or null
 * @param dialect                the same word in the dialect, or null when it's the same or there's no dialect
 * @param dialectTransliteration how {@code dialect} sounds in Latin letters, or null
 */
public record WordBankEntry(int rank, String text, String translation, Article article,
                            String transliteration, String dialect, String dialectTransliteration) {

    public WordBankEntry {
        if (rank < 1) {
            throw new IllegalArgumentException("rank must be 1 or more, got " + rank);
        }
        notBlank(text, "text");
        notBlank(translation, "translation");
        Objects.requireNonNull(article, "article");
        nullOrText(transliteration, "transliteration");
        nullOrText(dialect, "dialect");
        nullOrText(dialectTransliteration, "dialectTransliteration");
    }
}
