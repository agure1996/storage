package dev.wordnomad.api.claude.client;

/**
 * What came back from Claude: the text, how many tokens it used, and why it stopped.
 *
 * @param stopReason Anthropic's {@code stop_reason}: {@code end_turn} normally, {@code max_tokens} when cut off
 */
public record ClaudeReply(String text, String model, int inputTokens, int outputTokens, String stopReason) {

    /** A reply that ended normally. */
    public ClaudeReply(String text, String model, int inputTokens, int outputTokens) {
        this(text, model, inputTokens, outputTokens, "end_turn");
    }
}
