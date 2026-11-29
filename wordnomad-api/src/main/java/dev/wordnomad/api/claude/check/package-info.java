/**
 * Sentence check (Uitspraak): the learner types a short text, Claude corrects it, explains the change, translates it
 * and glosses the words.
 * <p>
 * As with Gesprek ({@code claude.conversation}), the browser never sends a prompt here: only the text, and the server
 * builds the prompt itself. That keeps the API key from being used for anything else, and lets the server clean the
 * text first ({@link CheckText}), wall it off from the instructions ({@link CheckPrompt}), check Claude's answer
 * before passing it on ({@link CheckReplyReader}) and limit how often it can be called ({@link CheckRateLimiter}).
 */
package dev.wordnomad.api.claude.check;
