package dev.wordnomad.api.word;

import java.io.Serializable;
import java.util.Objects;

/**
 * Primary key of {@link WordProgress}: the same word id can exist once per language pair.
 * A plain class (not a record) because JPA needs a no-argument constructor for id classes.
 */
public class WordProgressId implements Serializable {

    private String sourceLanguage;
    private String targetLanguage;
    private String id;

    protected WordProgressId() {
        // for JPA
    }

    public WordProgressId(String sourceLanguage, String targetLanguage, String id) {
        this.sourceLanguage = sourceLanguage;
        this.targetLanguage = targetLanguage;
        this.id = id;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof WordProgressId other
                && sourceLanguage.equals(other.sourceLanguage)
                && targetLanguage.equals(other.targetLanguage)
                && id.equals(other.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(sourceLanguage, targetLanguage, id);
    }
}
