package dev.wordnomad.api.content;

import java.util.List;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * A multiple-choice question about a dialogue, asked in the source language.
 *
 * @param answer index of the right option
 */
public record DialogueQuestion(String question, List<String> options, int answer) {

    public DialogueQuestion {
        notBlank(question, "question");
        options = List.copyOf(options);
        if (options.size() < 2) {
            throw new IllegalArgumentException("A question needs at least two options: " + question);
        }
        if (answer < 0 || answer >= options.size()) {
            throw new IllegalArgumentException("answer " + answer + " is not one of the " + options.size() + " options of: " + question);
        }
    }
}
