package dev.wordnomad.api.claude;

import dev.wordnomad.api.claude.client.ClaudeClient;
import dev.wordnomad.api.claude.client.ClaudeReply;
import dev.wordnomad.api.common.error.BadRequestException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;

/**
 * Sends the server's prompts to Claude, so the API key stays on the server. Every call is checked against the model
 * allow-list and the monthly budget, and recorded with its cost.
 */
@Service
public class ClaudeService {

    private final ClaudeClient client;
    private final ApiUsageRepository usageRepository;
    private final ClaudeProperties properties;
    private final Clock clock;

    public ClaudeService(ClaudeClient client, ApiUsageRepository usageRepository, ClaudeProperties properties, Clock clock) {
        this.client = client;
        this.usageRepository = usageRepository;
        this.properties = properties;
        this.clock = clock;
    }

    /** Not @Transactional on purpose: never hold a database transaction open while waiting on the network. */
    public ClaudeCompletion complete(ClaudePrompt request) {
        if (!properties.hasApiKey()) {
            throw new ClaudeNotConfiguredException();
        }
        String model = request.model() == null || request.model().isBlank() ? properties.defaultModel() : request.model();
        ClaudeProperties.ModelSettings settings = properties.models().get(model);
        if (settings == null) {
            throw new BadRequestException("Model '" + model + "' is not allowed. Allowed: " + properties.models().keySet());
        }
        BigDecimal spent = spentThisMonth();
        boolean counts = properties.countsUsage();   // false for the free fake Claude: not recorded, not budget-checked
        if (counts && spent.compareTo(properties.monthlyBudgetUsd()) >= 0) {
            throw new BudgetExceededException(spent, properties.monthlyBudgetUsd());
        }

        int maxTokens = Math.min(request.maxTokens() == null ? properties.maxOutputTokens() : request.maxTokens(),
                properties.maxOutputTokens());
        ClaudeReply reply = client.send(model, request.prompt(), maxTokens, settings.thinking());

        BigDecimal cost = CostCalculator.costUsd(settings, reply.inputTokens(), reply.outputTokens());
        String purpose = request.purpose() == null ? "general" : request.purpose();
        if (!counts) {
            return new ClaudeCompletion(reply.text(), reply.model(), reply.inputTokens(), reply.outputTokens(),
                    BigDecimal.ZERO, spent, properties.monthlyBudgetUsd(), reply.stopReason());
        }
        usageRepository.save(new ApiUsage(clock.instant(), model, purpose, reply.inputTokens(), reply.outputTokens(), cost));
        // A reply cut off at max_tokens is still billed and recorded; the browser sees stopReason and won't retry it.
        return new ClaudeCompletion(reply.text(), reply.model(), reply.inputTokens(), reply.outputTokens(),
                cost, spent.add(cost), properties.monthlyBudgetUsd(), reply.stopReason());
    }

    @Transactional(readOnly = true)
    public ClaudeUsage usageThisMonth() {
        Instant start = startOfMonth();
        return new ClaudeUsage(YearMonth.from(start.atOffset(ZoneOffset.UTC)).toString(),
                usageRepository.totalCostSince(start), properties.monthlyBudgetUsd(),
                usageRepository.countByUsedAtGreaterThanEqual(start), properties.hasApiKey());
    }

    private BigDecimal spentThisMonth() {
        return usageRepository.totalCostSince(startOfMonth());
    }

    private Instant startOfMonth() {
        return YearMonth.now(clock.withZone(ZoneOffset.UTC)).atDay(1).atStartOfDay(ZoneOffset.UTC).toInstant();
    }
}
