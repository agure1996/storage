/**
 * Gesprek's two Claude calls, marking a message and reviewing a conversation, with the prompts built here on the
 * server. The browser sends only ids (scene, style), the level and the turns; the scene, the speaking style, how
 * locals talk, the learner's weak spots and the word-bank hints come from the course content. So the API key can't
 * be used for anything but Gesprek's own prompts.
 * <p>
 * The prompt wording lives in {@code resources/prompts/conversation-*.txt}. It was moved here from the web app
 * unchanged, and {@code ConversationPromptsTest} checks it against reference prompts recorded from the old code.
 * Keep the marked phrases: the local fake Claude (fake-claude/mappings) recognises a prompt by them.
 */
package dev.wordnomad.api.claude.conversation;
