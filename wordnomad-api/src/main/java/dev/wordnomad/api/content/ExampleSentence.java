package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;
import static dev.wordnomad.api.content.ContentChecks.nullOrText;

/**
 * A short sentence that shows a word in use.
 *
 * @param word                   the word it shows, e.g. {@code fiets}
 * @param text                   the sentence in the target language (the standard form)
 * @param translation            the sentence in the source language
 * @param transliteration        how {@code text} sounds in Latin letters, or null
 * @param dialect                the sentence as said in the dialect, or null
 * @param dialectTransliteration how {@code dialect} sounds in Latin letters, or null
 */
public record ExampleSentence(String word, String text, String translation,
                              String transliteration, String dialect, String dialectTransliteration) {

    public ExampleSentence {
        notBlank(word, "word");
        notBlank(text, "text");
        notBlank(translation, "translation");
        nullOrText(transliteration, "transliteration");
        nullOrText(dialect, "dialect");
        nullOrText(dialectTransliteration, "dialectTransliteration");
    }
}
