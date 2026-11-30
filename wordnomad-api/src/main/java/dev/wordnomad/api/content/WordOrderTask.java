package dev.wordnomad.api.content;

import java.util.List;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * A sentence to build: the page shuffles {@code words} and the learner puts them back in order.
 *
 * @param words the answer, in the right order
 */
public record WordOrderTask(String translation, List<String> words) {

    public WordOrderTask {
        notBlank(translation, "translation");
        words = List.copyOf(words);
        if (words.size() < 2) {
            throw new IllegalArgumentException("Task \"" + translation + "\" needs at least two words");
        }
        words.forEach(w -> notBlank(w, "word"));
    }
}
