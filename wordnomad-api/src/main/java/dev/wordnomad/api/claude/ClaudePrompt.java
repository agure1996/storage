package dev.wordnomad.api.claude;

/**
 * One call to Claude, with a prompt built on the server (Gesprek in {@code claude.conversation}, the sentence check in
 * {@code claude.check}); the browser never writes a prompt. {@code maxTokens} and {@code model} may be null (server
 * defaults); {@code purpose} ("mark", "review", "check") labels the usage record.
 */
public record ClaudePrompt(String prompt, Integer maxTokens, String model, String purpose) {
}
