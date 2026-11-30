package dev.wordnomad.api.claude;

import dev.wordnomad.api.common.error.ApiException;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.util.Map;

/** This month's spending has reached the budget. Becomes HTTP 429. */
public class BudgetExceededException extends ApiException {

    public BudgetExceededException(BigDecimal spent, BigDecimal budget) {
        super(HttpStatus.TOO_MANY_REQUESTS, "This month's Claude budget is used up ($" + spent
                + " of $" + budget + "). Raise wordnomad.claude.monthly-budget-usd to continue.");
    }

    /** Also a 429, so the web app needs the reason to tell it apart from Anthropic rate limiting. */
    @Override
    public Map<String, Object> details() {
        return Map.of("reason", "budgetUsed");
    }
}
