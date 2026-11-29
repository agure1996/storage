package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/** Two words that differ only in a short or a long vowel, e.g. "man" and "maan". */
public record VowelPair(String shortWord, String longWord, String meaning) {

    public VowelPair {
        notBlank(shortWord, "shortWord");
        notBlank(longWord, "longWord");
        notBlank(meaning, "meaning");
    }
}
