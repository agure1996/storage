package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

import java.util.List;

/**
 * One row of a verb table: who, and the form of each verb.
 *
 * @param who     the pronouns as shown, e.g. {@code jij / je}
 * @param spoken  the one pronoun read aloud with each form, e.g. {@code jij} ("jij bent")
 * @param meaning the pronoun in the learner's language
 * @param forms   one per verb, in the guide's verb order
 */
public record ConjugationRow(String who, String spoken, String meaning, List<String> forms) {

    public ConjugationRow {
        notBlank(who, "who");
        notBlank(spoken, "spoken");
        notBlank(meaning, "meaning");
        forms = List.copyOf(forms);
        forms.forEach(f -> notBlank(f, "form"));
    }
}
