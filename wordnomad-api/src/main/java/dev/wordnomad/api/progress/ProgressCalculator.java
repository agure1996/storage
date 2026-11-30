package dev.wordnomad.api.progress;

import dev.wordnomad.api.progress.Requirement.Skill;
import dev.wordnomad.api.progress.Requirement.Vocabulary;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Locale;

/**
 * Works out your level from known words and recent answers. Pure logic, no Spring:
 * milestones are reached in order, and falling below one drops you back to it, but never below the floor: the
 * highest full tier (A1, A2) you have ever reached, which the caller keeps (see {@link LevelFloor}).
 */
public final class ProgressCalculator {

    private final List<Milestone> ladder;

    public ProgressCalculator(List<Milestone> ladder) {
        if (ladder.isEmpty()) {
            throw new IllegalArgumentException("The ladder needs at least one milestone");
        }
        this.ladder = List.copyOf(ladder);
    }

    public ProgressResult calculate(int knownWords, Collection<AttemptSnapshot> attempts, Instant now) {
        return calculate(knownWords, attempts, now, null);
    }

    /** @param floorTier the highest full tier reached before (e.g. "A1"), or null; the level never goes below it */
    public ProgressResult calculate(int knownWords, Collection<AttemptSnapshot> attempts, Instant now, String floorTier) {
        int current = 0;
        for (int i = 1; i < ladder.size(); i++) {
            Milestone milestone = ladder.get(i);
            if (!milestone.measurable() || !allMet(milestone, knownWords, attempts, now)) {
                break;
            }
            current = i;
        }
        current = Math.max(current, rank(floorTier));

        Milestone next = current + 1 < ladder.size() && ladder.get(current + 1).measurable()
                ? ladder.get(current + 1)
                : null;
        if (next == null) {
            return new ProgressResult(ladder.get(current), null, 1, List.of(), knownWords);
        }
        List<RequirementResult> results = next.requirements().stream()
                .map(requirement -> evaluate(requirement, knownWords, attempts, now))
                .toList();
        double progress = results.stream().mapToDouble(RequirementResult::progress).average().orElse(1);
        return new ProgressResult(ladder.get(current), next, progress, results, knownWords);
    }

    /** Where a milestone sits on the ladder (0 for A0, or for an unknown or missing tag). */
    public int rank(String tag) {
        for (int i = 0; i < ladder.size(); i++) {
            if (ladder.get(i).tag().equals(tag)) {
                return i;
            }
        }
        return 0;
    }

    private boolean allMet(Milestone milestone, int knownWords, Collection<AttemptSnapshot> attempts, Instant now) {
        return milestone.requirements().stream().allMatch(r -> evaluate(r, knownWords, attempts, now).met());
    }

    private RequirementResult evaluate(Requirement requirement, int knownWords, Collection<AttemptSnapshot> attempts, Instant now) {
        return switch (requirement) {
            case Vocabulary vocabulary -> new RequirementResult(requirement,
                    "Know " + vocabulary.words() + " words",
                    Math.min(1, knownWords / (double) vocabulary.words()),
                    knownWords >= vocabulary.words(),
                    Math.min(knownWords, vocabulary.words()) + " / " + vocabulary.words());
            case Skill skill -> {
                SkillScore score = SkillScore.of(attempts, skill.mode(), skill.level(), now);
                yield new RequirementResult(requirement,
                        capitalise(skill.mode().label()) + " " + skill.level().code() + " at 70%",
                        score.progress(),
                        score.passed(),
                        score.answers() == 0 ? "no answers yet" : Math.round(score.accuracy() * 100) + "% over " + score.answers());
            }
        };
    }

    private static String capitalise(String text) {
        return text.substring(0, 1).toUpperCase(Locale.ROOT) + text.substring(1);
    }
}
