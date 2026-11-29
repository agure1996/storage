/**
 * Downstream calls to Anthropic. The only package that knows Anthropic's URL, headers and JSON.
 * Everything else uses the {@link dev.wordnomad.api.claude.client.ClaudeClient} interface, so tests can replace it.
 */
package dev.wordnomad.api.claude.client;
