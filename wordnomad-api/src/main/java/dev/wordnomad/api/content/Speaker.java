package dev.wordnomad.api.content;

import java.util.Objects;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/** One of the two people in a dialogue. */
public record Speaker(String name, Voice voice) {

    public Speaker {
        notBlank(name, "name");
        Objects.requireNonNull(voice, "voice");
    }
}
