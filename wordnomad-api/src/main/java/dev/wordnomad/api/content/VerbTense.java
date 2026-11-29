package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

import java.util.List;
import java.util.Objects;

/**
 * The verb table for one tense.
 *
 * @param note how the forms work, in the learner's own language
 */
public record VerbTense(Tense tense, String note, List<ConjugationRow> rows) {

    public VerbTense {
        Objects.requireNonNull(tense, "tense");
        notBlank(note, "note");
        rows = List.copyOf(rows);
        if (rows.isEmpty()) {
            throw new IllegalArgumentException(tense + " table has no rows");
        }
    }
}
