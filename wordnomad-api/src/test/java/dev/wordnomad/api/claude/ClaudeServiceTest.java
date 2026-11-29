package dev.wordnomad.api.claude;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import dev.wordnomad.api.claude.client.ClaudeClient;
import dev.wordnomad.api.claude.client.ClaudeReply;
import dev.wordnomad.api.common.error.BadRequestException;
import dev.wordnomad.api.support.Fixtures;
import java.math.BigDecimal;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

/** Pure unit test: the Claude client is a Mockito mock, so nothing goes over the network. */
@ExtendWith(MockitoExtension.class)
class ClaudeServiceTest {

    private static final String HAIKU = "claude-haiku-4-5-20251001";

    @Mock
    ClaudeClient client;
    @Mock
    ApiUsageRepository usageRepository;

    private static final String SONNET = "claude-sonnet-5-5";

    private Boolean countUsage;   // null: the default, every call counts

    private ClaudeService serviceWithKey(String apiKey) {
        ClaudeProperties properties = new ClaudeProperties(apiKey, "http://never-called.invalid", HAIKU, 1200,
                new BigDecimal("5.00"),
                Map.of(HAIKU, new ClaudeProperties.ModelSettings(new BigDecimal("1.00"), new BigDecimal("5.00"), null),
                        SONNET, new ClaudeProperties.ModelSettings(new BigDecimal("3.00"), new BigDecimal("15.00"), "between_tools")),
                countUsage);
        return new ClaudeService(client, usageRepository, properties, Fixtures.fixedClock());
    }

    @Test
    void sendsThePromptAndRecordsTheCost() {
        when(usageRepository.totalCostSince(any())).thenReturn(new BigDecimal("0.10"));
        when(client.send(HAIKU, "Hallo", 600, null)).thenReturn(new ClaudeReply("{\"ok\":true}", HAIKU, 1000, 250));

        ClaudeCompletion response = serviceWithKey("sk-test").complete(new ClaudePrompt("Hallo", 600, null, "mark"));

        assertThat(response.text()).isEqualTo("{\"ok\":true}");
        assertThat(response.costUsd()).isEqualByComparingTo("0.00225");
        assertThat(response.monthSpendUsd()).isEqualByComparingTo("0.10225");
        ArgumentCaptor<ApiUsage> saved = ArgumentCaptor.forClass(ApiUsage.class);
        verify(usageRepository).save(saved.capture());
        assertThat(saved.getValue().getPurpose()).isEqualTo("mark");
    }

    @Test
    void capsTheOutputLength() {
        when(usageRepository.totalCostSince(any())).thenReturn(BigDecimal.ZERO);
        when(client.send(eq(HAIKU), anyString(), anyInt(), any())).thenReturn(new ClaudeReply("x", HAIKU, 1, 1));

        serviceWithKey("sk-test").complete(new ClaudePrompt("Hallo", 4000, null, null));

        verify(client).send(HAIKU, "Hallo", 1200, null);
    }

    @Test
    void refusesWhenTheMonthlyBudgetIsUsed() {
        when(usageRepository.totalCostSince(any())).thenReturn(new BigDecimal("5.00"));

        assertThatThrownBy(() -> serviceWithKey("sk-test").complete(new ClaudePrompt("Hallo", null, null, null)))
                .isInstanceOf(BudgetExceededException.class);
        verify(client, never()).send(anyString(), anyString(), anyInt(), any());
    }

    @Test
    void refusesWithoutAnApiKey() {
        assertThatThrownBy(() -> serviceWithKey("").complete(new ClaudePrompt("Hallo", null, null, null)))
                .isInstanceOf(ClaudeNotConfiguredException.class);
    }

    @Test
    void refusesModelsThatAreNotConfigured() {
        assertThatThrownBy(() -> serviceWithKey("sk-test").complete(new ClaudePrompt("Hallo", null, "some-other-model", null)))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void sendsEachModelItsOwnThinkingSetting() {
        when(usageRepository.totalCostSince(any())).thenReturn(BigDecimal.ZERO);
        when(client.send(eq(SONNET), anyString(), anyInt(), any())).thenReturn(new ClaudeReply("x", SONNET, 1, 1));

        serviceWithKey("sk-test").complete(new ClaudePrompt("Hallo", 600, SONNET, null));

        verify(client).send(SONNET, "Hallo", 600, "between_tools");
    }

    @Test
    void aCutOffReplyIsRecordedAndPassedOn() {
        when(usageRepository.totalCostSince(any())).thenReturn(BigDecimal.ZERO);
        when(client.send(eq(HAIKU), anyString(), anyInt(), any()))
                .thenReturn(new ClaudeReply("{\"feedback\":", HAIKU, 1000, 600, "max_tokens"));

        ClaudeCompletion response = serviceWithKey("sk-test").complete(new ClaudePrompt("Hallo", 600, null, "mark"));

        assertThat(response.stopReason()).isEqualTo("max_tokens");
        verify(usageRepository).save(any(ApiUsage.class));   // billed by Anthropic, so it counts towards the budget
    }

    @Test
    void fakeCallsAreNotRecordedAndNeverBlockedByTheRealBudget() {
        countUsage = false;   // the fake-claude profile
        when(usageRepository.totalCostSince(any())).thenReturn(new BigDecimal("9.00"));   // over the $5 budget
        when(client.send(eq(HAIKU), anyString(), anyInt(), any())).thenReturn(new ClaudeReply("{}", HAIKU, 900, 120));

        ClaudeCompletion response = serviceWithKey("fake-key").complete(new ClaudePrompt("Hallo", 600, null, "mark"));

        assertThat(response.costUsd()).isZero();
        assertThat(response.monthSpendUsd()).isEqualByComparingTo("9.00");
        verify(usageRepository, never()).save(any());
    }
}
