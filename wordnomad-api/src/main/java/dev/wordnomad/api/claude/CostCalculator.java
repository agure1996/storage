package dev.wordnomad.api.claude;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Turns token counts into US dollars. Pure function, easy to test. */
public final class CostCalculator {

    private static final BigDecimal ONE_MILLION = BigDecimal.valueOf(1_000_000);

    private CostCalculator() {
    }

    public static BigDecimal costUsd(ClaudeProperties.ModelSettings price, int inputTokens, int outputTokens) {
        BigDecimal input = price.inputPerMillion().multiply(BigDecimal.valueOf(inputTokens));
        BigDecimal output = price.outputPerMillion().multiply(BigDecimal.valueOf(outputTokens));
        return input.add(output).divide(ONE_MILLION, 6, RoundingMode.HALF_UP);
    }
}
