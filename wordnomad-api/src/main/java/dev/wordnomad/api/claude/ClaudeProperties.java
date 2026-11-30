package dev.wordnomad.api.claude;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.math.BigDecimal;
import java.util.Map;

/**
 * Settings for calling Claude, bound from {@code wordnomad.claude.*} in application.yml.
 * The app refuses to start if these are invalid, rather than failing later at runtime.
 *
 * @param countUsage whether calls are recorded and checked against the monthly budget. Default true; the
 *                   fake-claude profile sets it false, so practising against the free fake doesn't add calls to the
 *                   month or get blocked by the real budget.
 */
@Validated
@ConfigurationProperties(prefix = "wordnomad.claude")
public record ClaudeProperties(
        String apiKey,
        @NotBlank String baseUrl,
        @NotBlank String defaultModel,
        @Positive int maxOutputTokens,
        @NotNull @Positive BigDecimal monthlyBudgetUsd,
        @NotEmpty Map<String, @Valid ModelSettings> models,
        Boolean countUsage) {

    /**
     * One allowed model: its price in US dollars per million tokens, and how to tell it not to think before answering.
     *
     * @param thinking sent as Anthropic's {@code thinking.type}, or nothing when null. Every call here wants a short
     *                 JSON answer, so no thinking up front. Models differ in how to say that, and the wrong way is a
     *                 400: Haiku 4.5 doesn't think unless asked (leave it out); Sonnet 5.5 thinks by default, rejects
     *                 {@code disabled} and wants {@code between_tools}. Check a new model's docs before adding it.
     */
    public record ModelSettings(@NotNull BigDecimal inputPerMillion, @NotNull BigDecimal outputPerMillion, String thinking) {
    }

    /** False only when {@code count-usage: false} (the fake Claude): its calls are free and don't count. */
    public boolean countsUsage() {
        return countUsage == null || countUsage;
    }

    public boolean hasApiKey() {
        return apiKey != null && !apiKey.isBlank();
    }
}
