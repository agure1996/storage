package dev.wordnomad.api.claude.client;

/**
 * The downstream call to Claude: sends one prompt, returns the text and token counts.
 * <p>
 * An interface so the rest of the app (and its tests) never depend on HTTP details.
 * {@link AnthropicClaudeClient} is the real implementation; unit tests mock this interface,
 * and HTTP-level tests point the real implementation at WireMock instead of Anthropic.
 */
public interface ClaudeClient {

    /**
     * @param thinking Anthropic's {@code thinking.type} for this model (see {@code ClaudeProperties.ModelSettings}),
     *                 or null to send none
     */
    ClaudeReply send(String model, String prompt, int maxTokens, String thinking);
}
