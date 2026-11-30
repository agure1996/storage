package dev.wordnomad.api.claude.client;

import dev.wordnomad.api.claude.ClaudeProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.io.InputStream;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.stream.Collectors;

/**
 * Calls the Anthropic Messages API ({@code POST {base-url}/v1/messages}).
 * The base URL comes from {@code wordnomad.claude.base-url}; tests point it at WireMock.
 * <p>
 * The HTTP client is configured explicitly rather than left to defaults:
 * <ul>
 *   <li><b>HTTP/1.1</b>: Java's client otherwise tries an HTTP/2 upgrade on plain {@code http://} URLs,
 *       which WireMock (and some proxies) drop on requests with a body. Anthropic works fine on 1.1.</li>
 *   <li><b>Timeouts</b>: without them a hung connection would block a request thread forever.
 *       A long marking or review reply can take tens of seconds, hence the generous read timeout.</li>
 * </ul>
 */
@Component
public class AnthropicClaudeClient implements ClaudeClient {

    static final String API_VERSION = "2023-06-01";
    static final String MESSAGES_PATH = "/v1/messages";
    static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(10);
    static final Duration READ_TIMEOUT = Duration.ofSeconds(90);

    private static final Logger log = LoggerFactory.getLogger(AnthropicClaudeClient.class);
    private static final ObjectMapper JSON = new JsonMapper();

    private final RestClient restClient;

    public AnthropicClaudeClient(RestClient.Builder builder, ClaudeProperties properties) {
        this.restClient = builder
                .requestFactory(requestFactory())
                .baseUrl(properties.baseUrl())
                .defaultHeader("x-api-key", properties.apiKey() == null ? "" : properties.apiKey())
                .defaultHeader("anthropic-version", API_VERSION)
                .build();
    }

    @Override
    public ClaudeReply send(String model, String prompt, int maxTokens, String thinking) {
        AnthropicMessagesResponse response;
        try {
            response = restClient.post()
                    .uri(MESSAGES_PATH)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(AnthropicMessagesRequest.singleUserMessage(model, maxTokens, prompt, thinking))
                    .retrieve()
                    .onStatus(HttpStatusCode::isError, (req, res) -> {
                        int status = res.getStatusCode().value();
                        String body = readBody(res.getBody());
                        String message = errorMessage(body);
                        // Anthropic's error says exactly what was wrong (it never contains the key): log it.
                        log.warn("Claude ({}) refused the call: HTTP {} {}", model, status,
                                message != null ? message : abbreviate(body));
                        throw new ClaudeApiException(status, message);
                    })
                    .body(AnthropicMessagesResponse.class);
        } catch (ResourceAccessException offline) {
            log.warn("Could not reach Claude: {}", offline.getMessage());
            throw ClaudeApiException.unreachable(offline);
        }
        if (response == null) {
            throw new ClaudeApiException(0);
        }
        return toReply(response, model);
    }

    private static String readBody(InputStream body) {
        try (body) {
            return new String(body.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException | RuntimeException unreadable) {
            return "";
        }
    }

    /** {@code error.message} from Anthropic's error body ({@code {"type":"error","error":{"type":…,"message":…}}}). */
    static String errorMessage(String body) {
        if (body == null || body.isBlank()) {
            return null;
        }
        try {
            JsonNode message = JSON.readTree(body).path("error").path("message");
            return message.isString() ? message.asString() : null;
        } catch (JacksonException notJson) {
            return null;
        }
    }

    private static String abbreviate(String body) {
        if (body == null || body.isBlank()) {
            return "(no body)";
        }
        return body.length() > 600 ? body.substring(0, 600) + "…" : body;
    }

    private static JdkClientHttpRequestFactory requestFactory() {
        HttpClient httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(CONNECT_TIMEOUT)
                .build();
        JdkClientHttpRequestFactory factory = new JdkClientHttpRequestFactory(httpClient);
        factory.setReadTimeout(READ_TIMEOUT);
        return factory;
    }

    private static ClaudeReply toReply(AnthropicMessagesResponse response, String requestedModel) {
        // Cut off at the token limit: the JSON answer is incomplete. Said in the log, so it's never a mystery again.
        if ("max_tokens".equals(response.stopReason())) {
            log.warn("Claude ({}) hit max_tokens: the reply was cut off ({} output tokens)", requestedModel,
                    response.usage() == null ? "?" : response.usage().outputTokens());
        }
        String text = response.content() == null ? "" : response.content().stream()
                .filter(block -> "text".equals(block.type()))
                .map(AnthropicMessagesResponse.ContentBlock::text)
                .collect(Collectors.joining());
        AnthropicMessagesResponse.Usage usage = response.usage() == null
                ? new AnthropicMessagesResponse.Usage(0, 0) : response.usage();
        return new ClaudeReply(text, response.model() == null ? requestedModel : response.model(),
                usage.inputTokens(), usage.outputTokens(), response.stopReason());
    }
}
