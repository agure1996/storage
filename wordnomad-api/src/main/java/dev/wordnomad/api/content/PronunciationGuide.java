package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

import java.util.List;

/**
 * Fixed material for the pronunciation page: phrases to hear, verb tables and the vowel guide.
 * Written for one language pair, because the explanations compare with the learner's own language.
 *
 * @param verbs  the verbs in the tables, in column order; every row has one form per verb
 * @param tenses one table per tense
 */
public record PronunciationGuide(List<String> phrases, List<Verb> verbs, List<VerbTense> tenses, List<VowelGroup> vowelGroups) {

    public PronunciationGuide {
        phrases = List.copyOf(phrases);
        verbs = List.copyOf(verbs);
        tenses = List.copyOf(tenses);
        vowelGroups = List.copyOf(vowelGroups);
        phrases.forEach(p -> notBlank(p, "phrase"));
        for (VerbTense tense : tenses) {
            for (ConjugationRow row : tense.rows()) {
                if (row.forms().size() != verbs.size()) {
                    throw new IllegalArgumentException("%s row \"%s\" has %d forms for %d verbs"
                            .formatted(tense.tense(), row.who(), row.forms().size(), verbs.size()));
                }
            }
        }
    }
}
