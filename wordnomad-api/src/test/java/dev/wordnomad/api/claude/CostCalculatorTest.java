package dev.wordnomad.api.claude;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class CostCalculatorTest {

    @Test
    void pricesInputAndOutputSeparately() {
        var haiku = new ClaudeProperties.ModelSettings(new BigDecimal("1.00"), new BigDecimal("5.00"), null);

        // 1,000 in × $1/M + 250 out × $5/M = $0.001 + $0.00125
        assertThat(CostCalculator.costUsd(haiku, 1_000, 250)).isEqualByComparingTo("0.00225");
    }

    @Test
    void zeroTokensCostNothing() {
        var price = new ClaudeProperties.ModelSettings(BigDecimal.ONE, BigDecimal.ONE, null);
        assertThat(CostCalculator.costUsd(price, 0, 0)).isEqualByComparingTo("0");
    }
}
