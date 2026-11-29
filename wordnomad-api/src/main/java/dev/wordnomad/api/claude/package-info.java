/**
 * Claude for the study pages: budget check, cost tracking and rate limits. The prompts are built here on the server,
 * never by the browser: Gesprek's in {@code claude.conversation}, the sentence check's in {@code claude.check}.
 * HTTP in from the browser is in {@code claude.api}; HTTP out to Anthropic is in {@code claude.client}.
 */
package dev.wordnomad.api.claude;
