package dev.wordnomad.api.content;

import java.util.HashSet;
import java.util.List;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * How locals really talk in one dialect, beyond its words: the replies a greeting expects, how people address each
 * other, the little reactions and fillers, everyday religious phrases, politeness habits, loanwords, and what a
 * local would never say. The conversation partner is given it (so it sounds like a real Cairene or Saudi), the
 * "natural" correction follows it, and the learner can study it on the Conversation page.
 *
 * @param dialect the dialect's locale, as in Language.dialects, e.g. "ar-EG"
 * @param summary one or two sentences on the dialect's feel, in the source language
 * @param habits  ways of talking worth knowing, one per line, in the source language
 */
public record SpeechProfile(String dialect, String summary, List<String> habits, List<ProfileSection> sections) {

    public SpeechProfile {
        notBlank(dialect, "dialect");
        notBlank(summary, "summary");
        habits = habits == null ? List.of() : List.copyOf(habits);
        habits.forEach(h -> notBlank(h, "habit"));
        sections = List.copyOf(sections);
        if (sections.isEmpty()) {
            throw new IllegalArgumentException("The " + dialect + " profile has no sections");
        }
        if (new HashSet<>(sections.stream().map(ProfileSection::id).toList()).size() != sections.size()) {
            throw new IllegalArgumentException("Two sections of the " + dialect + " profile share an id");
        }
    }
}
