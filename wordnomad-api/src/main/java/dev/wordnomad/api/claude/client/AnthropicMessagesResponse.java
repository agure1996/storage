package dev.wordnomad.api.claude.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

/** JSON reply of Anthropic's {@code POST /v1/messages} (only the fields we read; the rest is ignored). */
@JsonIgnoreProperties(ignoreUnknown = true)
record AnthropicMessagesResponse(String model, List<ContentBlock> content, Usage usage, @JsonProperty("stop_reason") String stopReason) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    record ContentBlock(String type, String text) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Usage(@JsonProperty("input_tokens") int inputTokens, @JsonProperty("output_tokens") int outputTokens) {
    }
}
