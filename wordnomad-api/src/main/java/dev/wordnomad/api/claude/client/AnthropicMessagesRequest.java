package dev.wordnomad.api.claude.client;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/**
 * JSON body of Anthropic's {@code POST /v1/messages} (only the fields we send).
 * {@code thinking} is left out when null: which value a model accepts is set per model in application.yml
 * ({@code wordnomad.claude.models.<id>.thinking}), because the wrong one is a 400.
 */
record AnthropicMessagesRequest(
        String model,
        @JsonProperty("max_tokens") int maxTokens,
        List<Message> messages,
        @JsonInclude(JsonInclude.Include.NON_NULL) Thinking thinking) {

    static AnthropicMessagesRequest singleUserMessage(String model, int maxTokens, String prompt, String thinking) {
        return new AnthropicMessagesRequest(model, maxTokens, List.of(new Message("user", prompt)),
                thinking == null || thinking.isBlank() ? null : new Thinking(thinking));
    }

    record Message(String role, String content) {
    }

    record Thinking(String type) {
    }
}
