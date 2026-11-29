package dev.wordnomad.api.progress;

import static dev.wordnomad.api.practice.ContentLevel.SENTENCES;
import static dev.wordnomad.api.practice.ContentLevel.WORDS;
import static dev.wordnomad.api.practice.PracticeMode.COMPREHENSION;
import static dev.wordnomad.api.practice.PracticeMode.DICTATION;
import static dev.wordnomad.api.practice.PracticeMode.SPEAKING;

import dev.wordnomad.api.progress.Requirement.Skill;
import dev.wordnomad.api.progress.Requirement.Vocabulary;
import java.util.List;

/**
 * The milestones in order, the same for every language pair (CEFR levels are language-neutral).
 * Names are in English, the only source language so far.
 */
public final class MilestoneLadder {

    public static final List<Milestone> DEFAULT = List.of(
            Milestone.of("A0", "Beginner"),
            Milestone.of("A1.1", "First words", new Vocabulary(100)),
            Milestone.of("A1.2", "I can hear it", new Vocabulary(250), new Skill(DICTATION, WORDS)),
            Milestone.of("A1", "A1 reached", new Vocabulary(450), new Skill(COMPREHENSION, WORDS), new Skill(SPEAKING, WORDS)),
            Milestone.of("A2.1", "Following sentences", new Vocabulary(650), new Skill(DICTATION, SENTENCES)),
            Milestone.of("A2", "A2 reached", new Vocabulary(850), new Skill(COMPREHENSION, SENTENCES), new Skill(SPEAKING, SENTENCES)),
            Milestone.locked("B1", "Independent"),
            Milestone.locked("B2", "Fluent"),
            Milestone.locked("C1", "Advanced"),
            Milestone.locked("C2", "Mastery"));

    private MilestoneLadder() {
    }
}
