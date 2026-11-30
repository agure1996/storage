package dev.wordnomad.api.content;

import java.util.List;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * One kind of local speech in a {@link SpeechProfile}: greetings, how people address each other, reactions …
 *
 * @param id    stable key, e.g. {@code greetings}
 * @param title in the source language, e.g. "Greetings and their replies"
 */
public record ProfileSection(String id, String title, List<LocalPhrase> phrases) {

    public ProfileSection {
        notBlank(id, "id");
        if (!id.matches("[a-z0-9-]{1,40}")) {
            throw new IllegalArgumentException("Section id \"" + id + "\" must be lower-case letters, digits or '-'");
        }
        notBlank(title, "title");
        phrases = List.copyOf(phrases);
        if (phrases.isEmpty()) {
            throw new IllegalArgumentException("Section " + id + " has no phrases");
        }
    }
}
