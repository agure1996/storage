package dev.wordnomad.api.content;

import java.util.List;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/** An example sentence split into coloured parts, with what it shows and what it means. */
public record WordOrderExample(String title, String translation, List<SentencePart> parts) {

    public WordOrderExample {
        notBlank(title, "title");
        notBlank(translation, "translation");
        parts = List.copyOf(parts);
        if (parts.isEmpty()) {
            throw new IllegalArgumentException("Example \"" + title + "\" has no parts");
        }
    }
}
