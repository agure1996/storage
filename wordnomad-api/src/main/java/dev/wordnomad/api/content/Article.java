package dev.wordnomad.api.content;

/**
 * The article a word takes. {@link #PLURAL} marks a plural noun (always "de" in Dutch);
 * {@link #NONE} a word that is not a noun, or a language without articles.
 */
public enum Article {
    DE,
    HET,
    PLURAL,
    NONE;

    /** True for nouns, which is what the dictionary's "Nouns" filter shows. */
    public boolean isNoun() {
        return this != NONE;
    }
}
