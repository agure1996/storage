package dev.wordnomad.api.progress;

import java.util.List;

/**
 * A step on the level ladder, e.g. "A1.2 Ik hoor het".
 * {@code measurable} is false for B1 and above, which need real conversation to judge.
 */
public record Milestone(String tag, String name, List<Requirement> requirements, boolean measurable) {

    public static Milestone of(String tag, String name, Requirement... requirements) {
        return new Milestone(tag, name, List.of(requirements), true);
    }

    public static Milestone locked(String tag, String name) {
        return new Milestone(tag, name, List.of(), false);
    }

    /** A full CEFR tier (A0, A1, A2, B1 …), not a step on the way (A1.1, A2.1). Reaching one sets a floor. */
    public boolean isTier() {
        return tag.matches("[ABC][0-9]");
    }
}
