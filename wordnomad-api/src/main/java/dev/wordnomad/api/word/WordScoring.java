package dev.wordnomad.api.word;

import java.time.Duration;
import java.time.Instant;

/**
 * The scoring rules for remembering a word. Pure functions with no Spring or database,
 * so they are easy to read and to unit test. The study pages use the same rules.
 *
 * <ul>
 *   <li>Unused words keep 85% of their score per day (they fade).</li>
 *   <li>A right answer adds 20; a wrong answer takes 15. Scores stay between 0 and 100.</li>
 *   <li>A word is "known" while its current score is 50 or more.</li>
 * </ul>
 */
public final class WordScoring {

    public static final double DAILY_RETENTION = 0.85;
    public static final double CORRECT_BONUS = 20;
    public static final double WRONG_PENALTY = 15;
    public static final double FIRST_CORRECT_SCORE = 50;
    public static final double FIRST_WRONG_SCORE = 15;
    /** Score of a word added by hand: fading, so it comes up in the next review round. */
    public static final double ADDED_SCORE = 30;
    public static final double KNOWN_THRESHOLD = 50;

    private static final double MILLIS_PER_DAY = Duration.ofDays(1).toMillis();

    private WordScoring() {
    }

    /** The score now, after fading since {@code lastUsedAt}. */
    public static double currentScore(double storedScore, Instant lastUsedAt, Instant now) {
        double days = Math.max(0, Duration.between(lastUsedAt, now).toMillis() / MILLIS_PER_DAY);
        return clamp(storedScore * Math.pow(DAILY_RETENTION, days));
    }

    /** The new score after an answer, starting from the current (already faded) score. */
    public static double afterAnswer(double currentScore, boolean correct) {
        return clamp(correct ? currentScore + CORRECT_BONUS : currentScore - WRONG_PENALTY);
    }

    /** Score for a word answered for the very first time. */
    public static double firstScore(boolean correct) {
        return correct ? FIRST_CORRECT_SCORE : FIRST_WRONG_SCORE;
    }

    public static boolean isKnown(double currentScore) {
        return currentScore >= KNOWN_THRESHOLD;
    }

    private static double clamp(double score) {
        return Math.max(0, Math.min(100, score));
    }
}
