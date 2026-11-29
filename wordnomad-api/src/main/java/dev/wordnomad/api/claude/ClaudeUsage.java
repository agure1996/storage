package dev.wordnomad.api.claude;

import java.math.BigDecimal;

/** This month's Claude spending. {@code configured} is false when no API key is set. */
public record ClaudeUsage(String month, BigDecimal spentUsd, BigDecimal budgetUsd, long calls, boolean configured) {
}
