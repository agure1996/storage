package dev.wordnomad.api.content;

import java.util.List;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/** A group of vowel spellings that work the same way, e.g. "Long: doubled, or the syllable ends on the vowel". */
public record VowelGroup(String title, List<VowelSound> sounds) {

    public VowelGroup {
        notBlank(title, "title");
        sounds = List.copyOf(sounds);
        if (sounds.isEmpty()) {
            throw new IllegalArgumentException("Vowel group \"" + title + "\" has no sounds");
        }
    }
}
