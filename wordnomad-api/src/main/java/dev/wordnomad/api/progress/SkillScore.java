package dev.wordnomad.api.progress;

import dev.wordnomad.api.practice.ContentLevel;
import dev.wordnomad.api.practice.PracticeMode;

import java.time.Duration;
import java.time.Instant;
import java.util.Collection;

/**
 * Recent accuracy in one exercise. Only the last 14 days count, and newer answers count more
 * (each day older weighs 15% less), so the score drops if you stop practising.
 */
public record SkillScore(int answers, double accuracy) {

    public static final Duration WINDOW = Duration.ofDays(14);
    public static final int MIN_ANSWERS = 20;
    public static final double PASS_ACCURACY = 0.70;
    private static final double DAILY_WEIGHT = 0.85;
    private static final double MILLIS_PER_DAY = Duration.ofDays(1).toMillis();

    public static SkillScore of(Collection<AttemptSnapshot> attempts, PracticeMode mode, ContentLevel level, Instant now) {
        Instant from = now.minus(WINDOW);
        int answers = 0;
        double totalWeight = 0;
        double correctWeight = 0;
        for (AttemptSnapshot attempt : attempts) {
            if (attempt.mode() != mode || attempt.level() != level || !attempt.at().isAfter(from)) {
                continue;
            }
            double ageDays = Math.max(0, Duration.between(attempt.at(), now).toMillis() / MILLIS_PER_DAY);
            double weight = Math.pow(DAILY_WEIGHT, ageDays);
            answers++;
            totalWeight += weight;
            if (attempt.correct()) {
                correctWeight += weight;
            }
        }
        return new SkillScore(answers, totalWeight == 0 ? 0 : correctWeight / totalWeight);
    }

    public boolean passed() {
        return answers >= MIN_ANSWERS && accuracy >= PASS_ACCURACY;
    }

    /** 0..1: how close this skill is to passing (enough answers × good enough accuracy). */
    public double progress() {
        return Math.min(1, answers / (double) MIN_ANSWERS) * Math.min(1, accuracy / PASS_ACCURACY);
    }
}
