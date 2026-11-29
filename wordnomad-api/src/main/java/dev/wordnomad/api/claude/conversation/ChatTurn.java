package dev.wordnomad.api.claude.conversation;

import java.util.List;

/**
 * One line of a Gesprek conversation as the browser sends it: the learner's message ({@code text}, maybe spoken, with
 * the recogniser's other guesses) or the partner's ({@code nl}, in a speaking style). Cleaned and size-checked by
 * {@link ChatTurns} before it goes into a prompt.
 *
 * @param feedback the marking of a learner's message, for the review; null when not marked (or not needed)
 */
public record ChatTurn(boolean isLearner, String text, boolean voice, List<String> alts, String nl, String style,
                       Feedback feedback) {

    public ChatTurn {
        alts = alts == null ? List.of() : List.copyOf(alts);
    }

    public static ChatTurn learner(String text, boolean voice, List<String> alts, Feedback feedback) {
        return new ChatTurn(true, text, voice, alts, null, null, feedback);
    }

    public static ChatTurn partner(String nl, String style) {
        return new ChatTurn(false, null, false, List.of(), nl, style, null);
    }

    /** What the marking said about a message: the corrected sentence and its mistakes. */
    public record Feedback(String corrected, List<Issue> issues) {
        public Feedback {
            issues = issues == null ? List.of() : List.copyOf(issues);
        }
    }

    /** One mistake: its type and what was wrong and right. */
    public record Issue(String type, String wrong, String right) {
    }
}
