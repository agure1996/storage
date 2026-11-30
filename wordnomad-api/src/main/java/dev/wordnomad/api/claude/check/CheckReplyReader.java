package dev.wordnomad.api.claude.check;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.util.ArrayList;
import java.util.List;

/**
 * Reads Claude's answer and keeps only what was asked for: four known fields, plain strings, sensible lengths, at
 * most {@link CheckPrompt#MAX_WORDS} words. Anything else in the JSON is dropped. The browser only ever gets these
 * cleaned fields (as text, never as HTML).
 */
final class CheckReplyReader {

    static final int MAX_CORRECTED = 600;
    static final int MAX_REASON = 300;
    static final int MAX_TRANSLATION = 600;
    static final int MAX_WORD = 80;
    static final int MAX_MEANING = 160;

    private static final ObjectMapper JSON = new JsonMapper();

    private CheckReplyReader() {
    }

    /**
     * @param text       Claude's reply text
     * @param stopReason Anthropic's stop_reason ({@code max_tokens} when cut off)
     * @param original   the learner's cleaned text: used when Claude gives no correction
     * @throws UnreadableCheckException when there is no JSON object with a translation in it
     */
    static SentenceCheck.Answer read(String text, String stopReason, String original) {
        JsonNode root = parse(text);
        if (root == null || !root.isObject() || !root.path("translation").isString()) {
            throw new UnreadableCheckException("max_tokens".equals(stopReason));
        }
        String corrected = CheckText.answer(textOf(root, "corrected"), MAX_CORRECTED);
        if (corrected.isEmpty()) {
            corrected = original;
        }
        List<SentenceCheck.CheckedWord> words = new ArrayList<>();
        for (JsonNode w : root.path("words")) {
            String word = CheckText.answer(textOf(w, "word"), MAX_WORD);
            String meaning = CheckText.answer(textOf(w, "meaning"), MAX_MEANING);
            if (!word.isEmpty() && !meaning.isEmpty() && words.size() < CheckPrompt.MAX_WORDS) {
                words.add(new SentenceCheck.CheckedWord(word, meaning));
            }
        }
        return new SentenceCheck.Answer(corrected, CheckText.answer(textOf(root, "reason"), MAX_REASON),
                CheckText.answer(textOf(root, "translation"), MAX_TRANSLATION), words);
    }

    /** The JSON object in the reply, even with words around it; null when there is none. */
    private static JsonNode parse(String text) {
        if (text == null) {
            return null;
        }
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start < 0 || end <= start) {
            return null;
        }
        try {
            return JSON.readTree(text.substring(start, end + 1));
        } catch (JacksonException notJson) {
            return null;
        }
    }

    private static String textOf(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isString() ? value.asString() : "";
    }
}
