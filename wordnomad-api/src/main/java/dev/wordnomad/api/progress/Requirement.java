package dev.wordnomad.api.progress;

import dev.wordnomad.api.practice.ContentLevel;
import dev.wordnomad.api.practice.PracticeMode;

/** Something you must achieve to reach a milestone. */
public sealed interface Requirement {

    /** Know at least {@code words} words (current score 50+). */
    record Vocabulary(int words) implements Requirement {
    }

    /** Score at least 70% over 20+ recent answers in one exercise. */
    record Skill(PracticeMode mode, ContentLevel level) implements Requirement {
    }
}
