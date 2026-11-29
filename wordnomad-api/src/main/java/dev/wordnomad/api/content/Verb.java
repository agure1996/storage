package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * A verb in the pronunciation guide's tables.
 *
 * @param irregular true for verbs to learn by heart (zijn, hebben), false for one that shows the normal pattern
 */
public record Verb(String infinitive, String meaning, boolean irregular) {

    public Verb {
        notBlank(infinitive, "infinitive");
        notBlank(meaning, "meaning");
    }
}
