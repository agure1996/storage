package dev.wordnomad.api.content;

import java.util.HashSet;
import java.util.List;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * Fixed material for conversation practice (the Gesprek page): the role-play scenes and the partner's speaking
 * styles. The prompts that send these to Claude live in the web app; this is only the content.
 *
 * @param learnerFocus mistakes typical for a speaker of the source language, checked with extra care when marking
 * @param profiles     how locals talk in each dialect taught (see {@link SpeechProfile}); empty for a language without
 */
public record ConversationGuide(List<ConversationScene> scenes, List<TalkStyle> styles, String learnerFocus,
                                List<SpeechProfile> profiles) {

    public ConversationGuide {
        scenes = List.copyOf(scenes);
        styles = List.copyOf(styles);
        profiles = profiles == null ? List.of() : List.copyOf(profiles);
        if (new HashSet<>(profiles.stream().map(SpeechProfile::dialect).toList()).size() != profiles.size()) {
            throw new IllegalArgumentException("Two speech profiles are for the same dialect");
        }
        notBlank(learnerFocus, "learnerFocus");
        if (scenes.isEmpty() || styles.isEmpty()) {
            throw new IllegalArgumentException("A conversation guide needs at least one scene and one style");
        }
        if (new HashSet<>(scenes.stream().map(ConversationScene::id).toList()).size() != scenes.size()) {
            throw new IllegalArgumentException("Two scenes share an id");
        }
    }
}
