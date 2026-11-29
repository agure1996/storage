package dev.wordnomad.api.claude.client;

import static com.github.tomakehurst.wiremock.client.WireMock.aResponse;
import static com.github.tomakehurst.wiremock.client.WireMock.containing;
import static com.github.tomakehurst.wiremock.client.WireMock.equalTo;
import static com.github.tomakehurst.wiremock.client.WireMock.equalToJson;
import static com.github.tomakehurst.wiremock.client.WireMock.okJson;
import static com.github.tomakehurst.wiremock.client.WireMock.post;
import static com.github.tomakehurst.wiremock.client.WireMock.postRequestedFor;
import static com.github.tomakehurst.wiremock.client.WireMock.urlEqualTo;
import static com.github.tomakehurst.wiremock.core.WireMockConfiguration.wireMockConfig;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.github.tomakehurst.wiremock.junit5.WireMockExtension;
import dev.wordnomad.api.claude.ClaudeProperties;
import java.math.BigDecimal;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.RegisterExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.RestClient;

/**
 * Tests the real HTTP client against WireMock, a local fake of the Anthropic API.
 * Checks what we send (path, headers, JSON body) and how we read replies and errors. Never touches anthropic.com.
 */
class AnthropicClaudeClientTest {

    private static final String HAIKU = "claude-haiku-4-5-20251001";

    @RegisterExtension
    static WireMockExtension anthropic = WireMockExtension.newInstance()
            .options(wireMockConfig().dynamicPort())
            .build();

    private AnthropicClaudeClient clientForFake() {
        return clientFor(anthropic.getRuntimeInfo().getHttpBaseUrl());
    }

    private AnthropicClaudeClient clientFor(String baseUrl) {
        ClaudeProperties properties = new ClaudeProperties("test-key", baseUrl, HAIKU, 1200, new BigDecimal("5.00"),
                Map.of(HAIKU, new ClaudeProperties.ModelSettings(BigDecimal.ONE, BigDecimal.ONE, null)), null);
        return new AnthropicClaudeClient(RestClient.builder(), properties);
    }

    @Test
    void sendsTheMessagesRequestAnthropicExpects() {
        anthropic.stubFor(post(urlEqualTo("/v1/messages")).willReturn(okJson("""
                {"model":"claude-haiku-4-5-20251001","content":[{"type":"text","text":"Goed zo!"}],
                 "usage":{"input_tokens":12,"output_tokens":3}}""")));

        clientForFake().send(HAIKU, "Hallo", 600, null);

        anthropic.verify(postRequestedFor(urlEqualTo("/v1/messages"))
                .withHeader("x-api-key", equalTo("test-key"))
                .withHeader("anthropic-version", equalTo(AnthropicClaudeClient.API_VERSION))
                .withHeader("Content-Type", containing("application/json"))
                .withRequestBody(equalToJson("""
                        {"model":"claude-haiku-4-5-20251001","max_tokens":600,
                         "messages":[{"role":"user","content":"Hallo"}]}""")));
    }

    @Test
    void sendsTheThinkingSettingItIsGiven() {
        // Sonnet 5.5's setting in application.yml: it rejects {"type":"disabled"} with a 400.
        anthropic.stubFor(post(urlEqualTo("/v1/messages")).willReturn(okJson("""
                {"model":"claude-sonnet-5-5","content":[{"type":"text","text":"Goed zo!"}],
                 "usage":{"input_tokens":12,"output_tokens":3}}""")));

        clientForFake().send("claude-sonnet-5-5", "Hallo", 800, "between_tools");

        anthropic.verify(postRequestedFor(urlEqualTo("/v1/messages"))
                .withRequestBody(equalToJson("""
                        {"model":"claude-sonnet-5-5","max_tokens":800,
                         "messages":[{"role":"user","content":"Hallo"}],
                         "thinking":{"type":"between_tools"}}""")));
    }

    @Test
    void readsTextAndTokenCounts() {
        anthropic.stubFor(post(urlEqualTo("/v1/messages")).willReturn(okJson("""
                {"id":"msg_1","type":"message","model":"claude-haiku-4-5-20251001",
                 "content":[{"type":"text","text":"Goed "},{"type":"text","text":"zo!"}],
                 "stop_reason":"end_turn","usage":{"input_tokens":12,"output_tokens":3}}""")));

        ClaudeReply reply = clientForFake().send(HAIKU, "Hallo", 600, null);

        assertThat(reply).isEqualTo(new ClaudeReply("Goed zo!", HAIKU, 12, 3, "end_turn"));
    }

    @Test
    void aRefusedKeyBecomesBadGateway() {
        anthropic.stubFor(post(urlEqualTo("/v1/messages")).willReturn(aResponse().withStatus(401)));

        assertThatThrownBy(() -> clientForFake().send(HAIKU, "Hallo", 600, null))
                .isInstanceOfSatisfying(ClaudeApiException.class, ex -> {
                    assertThat(ex.upstreamStatus()).isEqualTo(401);
                    assertThat(ex.reason()).isEqualTo(ClaudeApiException.Reason.KEY_REFUSED);
                    assertThat(ex.status()).isEqualTo(HttpStatus.BAD_GATEWAY);
                });
    }

    @Test
    void rateLimitingIsPassedOnAs429() {
        anthropic.stubFor(post(urlEqualTo("/v1/messages")).willReturn(aResponse().withStatus(429)));

        assertThatThrownBy(() -> clientForFake().send(HAIKU, "Hallo", 600, null))
                .isInstanceOfSatisfying(ClaudeApiException.class,
                        ex -> assertThat(ex.status()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS));
    }

    @Test
    void aCutOffReplySaysSo() {
        anthropic.stubFor(post(urlEqualTo("/v1/messages")).willReturn(okJson("""
                {"model":"claude-haiku-4-5-20251001","content":[{"type":"text","text":"{\\"feedback\\":"}],
                 "stop_reason":"max_tokens","usage":{"input_tokens":12,"output_tokens":600}}""")));

        assertThat(clientForFake().send(HAIKU, "Hallo", 600, null).stopReason()).isEqualTo("max_tokens");
    }

    @Test
    void aRejectedRequestKeepsAnthropicsReason() {
        anthropic.stubFor(post(urlEqualTo("/v1/messages")).willReturn(aResponse().withStatus(400)
                .withHeader("Content-Type", "application/json")
                .withBody("""
                        {"type":"error","error":{"type":"invalid_request_error","message":"Use 'between_tools'."}}""")));

        assertThatThrownBy(() -> clientForFake().send("claude-sonnet-5-5", "Hallo", 600, "disabled"))
                .isInstanceOfSatisfying(ClaudeApiException.class, ex -> {
                    assertThat(ex.reason()).isEqualTo(ClaudeApiException.Reason.REJECTED);
                    assertThat(ex.upstreamMessage()).isEqualTo("Use 'between_tools'.");
                    assertThat(ex.details()).containsEntry("reason", "rejected")
                            .containsEntry("upstreamMessage", "Use 'between_tools'.");
                });
    }

    @Test
    void noCreditIsToldApartFromOtherRejections() {
        anthropic.stubFor(post(urlEqualTo("/v1/messages")).willReturn(aResponse().withStatus(400)
                .withHeader("Content-Type", "application/json")
                .withBody("""
                        {"type":"error","error":{"type":"invalid_request_error",
                         "message":"Your credit balance is too low to access the Anthropic API."}}""")));

        assertThatThrownBy(() -> clientForFake().send(HAIKU, "Hallo", 600, null))
                .isInstanceOfSatisfying(ClaudeApiException.class,
                        ex -> assertThat(ex.reason()).isEqualTo(ClaudeApiException.Reason.NO_CREDIT));
    }

    @Test
    void anOverloadedApiIsToldApartFromARejection() {
        anthropic.stubFor(post(urlEqualTo("/v1/messages")).willReturn(aResponse().withStatus(529)
                .withHeader("Content-Type", "application/json")
                .withBody("""
                        {"type":"error","error":{"type":"overloaded_error","message":"Overloaded"}}""")));

        assertThatThrownBy(() -> clientForFake().send(HAIKU, "Hallo", 600, null))
                .isInstanceOfSatisfying(ClaudeApiException.class, ex -> {
                    assertThat(ex.reason()).isEqualTo(ClaudeApiException.Reason.OVERLOADED);
                    assertThat(ex.status()).isEqualTo(HttpStatus.BAD_GATEWAY);
                });
    }

    @Test
    void anErrorBodyThatIsNotJsonStillGivesAClearError() {
        anthropic.stubFor(post(urlEqualTo("/v1/messages")).willReturn(aResponse().withStatus(502).withBody("<html>Bad gateway</html>")));

        assertThatThrownBy(() -> clientForFake().send(HAIKU, "Hallo", 600, null))
                .isInstanceOfSatisfying(ClaudeApiException.class, ex -> {
                    assertThat(ex.reason()).isEqualTo(ClaudeApiException.Reason.OVERLOADED);
                    assertThat(ex.upstreamMessage()).isNull();
                });
    }

    @Test
    void noConnectionBecomesAClearError() {
        // Port 9 ("discard") is closed on normal machines, so the connection is refused immediately.
        assertThatThrownBy(() -> clientFor("http://127.0.0.1:9").send(HAIKU, "Hallo", 600, null))
                .isInstanceOfSatisfying(ClaudeApiException.class, ex -> {
                    assertThat(ex.upstreamStatus()).isZero();
                    assertThat(ex.reason()).isEqualTo(ClaudeApiException.Reason.UNREACHABLE);
                    assertThat(ex.getCause()).as("the real network error is kept for the logs").isNotNull();
                });
    }
}
