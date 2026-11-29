package dev.wordnomad.api.claude;

import java.math.BigDecimal;

/**
 * Claude's answer plus what it cost and where this month's spending now stands.
 *
 * @param stopReason why Claude stopped: {@code end_turn} normally, {@code max_tokens} when the answer was cut off
 */
public record ClaudeCompletion(
        String text,
        String model,
        int inputTokens,
        int outputTokens,
        BigDecimal costUsd,
        BigDecimal monthSpendUsd,
        BigDecimal monthlyBudgetUsd,
        String stopReason) {
}
