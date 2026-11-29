package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/** One coloured part of a word-order example: a word or a group of words and the role it plays. */
public record SentencePart(String text, SentenceRole role) {

    public SentencePart {
        notBlank(text, "text");
        if (role == null) {
            throw new IllegalArgumentException("role must not be missing (" + text + ")");
        }
    }
}
