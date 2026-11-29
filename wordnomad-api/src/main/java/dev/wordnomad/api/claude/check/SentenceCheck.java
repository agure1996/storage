package dev.wordnomad.api.claude.check;

import java.math.BigDecimal;
import java.util.List;

/**
 * One checked text: what the learner wrote (cleaned), Claude's correction and why, a translation, and the words worth
 * knowing, plus what the check cost.
 *
 * @param changed decided here, not by Claude: whether {@code corrected} differs from {@code original}
 */
public record SentenceCheck(String original, String corrected, boolean changed, String reason, String translation,
                            List<CheckedWord> words, String model, BigDecimal costUsd, BigDecimal monthSpendUsd,
                            BigDecimal monthlyBudgetUsd) {

    public SentenceCheck {
        words = List.copyOf(words);
    }

    /** A word or fixed expression with its literal meaning, e.g. "toe aan" = "ready for". */
    public record CheckedWord(String word, String meaning) {
    }

    /** Claude's part of the answer, before the cost is added. */
    record Answer(String corrected, String reason, String translation, List<CheckedWord> words) {
    }
}
