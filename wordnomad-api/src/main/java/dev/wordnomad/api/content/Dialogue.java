package dev.wordnomad.api.content;

import java.util.List;
import java.util.Objects;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * A short listening scene between two speakers, with questions to answer afterwards.
 *
 * @param title       in the target language, e.g. {@code Kennismaken}
 * @param translation the title in the source language, e.g. {@code Meeting someone}
 */
public record Dialogue(String id, DialogueLevel level, String title, String translation,
                       List<Speaker> speakers, List<DialogueLine> lines, List<DialogueQuestion> questions) {

    public Dialogue {
        notBlank(id, "id");
        Objects.requireNonNull(level, "level");
        notBlank(title, "title");
        notBlank(translation, "translation");
        speakers = List.copyOf(speakers);
        lines = List.copyOf(lines);
        questions = List.copyOf(questions);
        if (speakers.size() != 2) {
            throw new IllegalArgumentException("Dialogue " + id + " needs exactly two speakers, has " + speakers.size());
        }
        if (lines.isEmpty()) {
            throw new IllegalArgumentException("Dialogue " + id + " has no lines");
        }
    }
}
