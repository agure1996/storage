package dev.wordnomad.api.content;

import static dev.wordnomad.api.content.ContentChecks.notBlank;

/**
 * A role-play with a goal: the partner opens with {@code openingLine}, the learner has a few messages to reach the goal.
 *
 * @param label the scene's name in the target language, e.g. "Bij de huisarts"
 * @param role    who the partner is and what they do, written for the prompt
 * @param dialect the dialect the scene is set in (Arabic: "ar-AE" for the Gulf, "ar-EG" for Cairo); it is offered with
 *                speaking styles in that dialect and with the standard language. Null for a scene that fits every style.
 */
public record ConversationScene(
        String id,
        String label,
        String partner,
        Voice partnerVoice,
        String place,
        String goal,
        String role,
        String openingLine,
        String openingTranslation,
        String dialect) {

    public ConversationScene {
        notBlank(id, "id");
        if (!id.matches("[a-z0-9-]{1,40}")) {
            throw new IllegalArgumentException("Scene id \"" + id + "\" must be lower-case letters, digits or '-'");
        }
        notBlank(label, "label");
        notBlank(partner, "partner");
        if (partnerVoice == null) {
            throw new IllegalArgumentException("partnerVoice must not be missing (" + id + ")");
        }
        notBlank(place, "place");
        notBlank(goal, "goal");
        notBlank(role, "role");
        notBlank(openingLine, "openingLine");
        notBlank(openingTranslation, "openingTranslation");
        ContentChecks.nullOrText(dialect, "dialect");
    }
}
