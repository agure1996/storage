package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

import java.util.Objects;

/** One of the two people in a dialogue. */
public record Speaker(String name, Voice voice) {

    public Speaker {
        notBlank(name, "name");
        Objects.requireNonNull(voice, "voice");
    }
}
