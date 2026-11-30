package dev.wordnomad.api.claude.client;

import com.github.tomakehurst.wiremock.junit5.WireMockExtension;
import dev.wordnomad.api.claude.ClaudeProperties;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.RegisterExtension;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.math.BigDecimal;
import java.util.Map;

import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.wireMockConfig;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Keeps the local fake Claude (the fake-claude/ folder) honest: our real HTTP client calls it and must get
 * back exactly what the Gesprek page expects. If someone breaks a mapping, this fails before anyone notices
 * a broken page.
 */
class FakeClaudeMappingsTest {

    private static final String HAIKU = "claude-haiku-4-5-20251001";
    private static final ObjectMapper JSON = new JsonMapper();

    @RegisterExtension
    static WireMockExtension fakeClaude = WireMockExtension.newInstance()
            .options(wireMockConfig().dynamicPort().usingFilesUnderDirectory("fake-claude"))
            .build();

    private AnthropicClaudeClient client(String apiKey) {
        ClaudeProperties properties = new ClaudeProperties(apiKey, fakeClaude.getRuntimeInfo().getHttpBaseUrl(), HAIKU, 1200,
                new BigDecimal("5.00"), Map.of(HAIKU, new ClaudeProperties.ModelSettings(BigDecimal.ONE, BigDecimal.ONE, null)), null);
        return new AnthropicClaudeClient(RestClient.builder(), properties);
    }

    private static String markPrompt(String partner, int message, String said) {
        return "1. A strict but kind Dutch tutor who marks the learner's LAST message.\n"
                + "2. The conversation partner: " + partner + ", a friendly waiter.\n"
                + "This is learner message " + message + " of 8.\n"
                + "The learner's last message to mark: \"\"\"" + said + "\"\"\"\n";
    }

    @Test
    void marksAMessageInTheShapeTheGesprekPageReads() throws Exception {
        ClaudeReply reply = client("fake-local-key").send(HAIKU, markPrompt("Sanne", 1, "Ik wil graag een \"koffie\"."), 600, null);

        JsonNode answer = JSON.readTree(reply.text());
        assertThat(answer.path("feedback").path("score").asInt()).isEqualTo(5);
        assertThat(answer.path("feedback").path("corrected").asString()).isEqualTo("Ik wil graag een \"koffie\".");
        assertThat(answer.path("reply").path("nl").asString()).isNotBlank();
        assertThat(answer.path("ended").isBoolean()).isTrue();
        assertThat(reply.inputTokens()).isPositive();
    }

    @Test
    void endsTheConversationFromMessageSix() throws Exception {
        ClaudeReply reply = client("fake-local-key").send(HAIKU, markPrompt("Sanne", 6, "De rekening, alstublieft."), 600, null);

        assertThat(JSON.readTree(reply.text()).path("ended").asBoolean()).isTrue();
    }

    @Test
    void refusesAMissingKeyLikeTheRealApi() {
        assertThatThrownBy(() -> client("").send(HAIKU, "Hallo", 600, null))
                .isInstanceOfSatisfying(ClaudeApiException.class, ex -> assertThat(ex.upstreamStatus()).isEqualTo(401));
    }
}
