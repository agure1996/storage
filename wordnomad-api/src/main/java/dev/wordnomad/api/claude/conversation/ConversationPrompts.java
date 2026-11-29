package dev.wordnomad.api.claude.conversation;

import dev.wordnomad.api.content.ConversationScene;
import dev.wordnomad.api.content.LocalPhrase;
import dev.wordnomad.api.content.SpeechProfile;
import dev.wordnomad.api.content.TalkStyle;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Gesprek's two prompts, word for word as the web app used to build them (see the package docs). The long fixed text
 * is in {@code resources/prompts/conversation-mark.txt} and {@code conversation-review.txt}, with {@code {{name}}}
 * placeholders; the parts that depend on the conversation are built here.
 */
public final class ConversationPrompts {

    /** You get this many messages; the partner wraps up near the end. */
    public static final int MAX_MESSAGES = 8;
    /** How many turns of history go into the marking prompt. */
    static final int RECENT_TURNS = 9;

    private static final String SPOKEN = "IMPORTANT: this message was SPOKEN and turned into text by Windows speech recognition in {{name}}. Ignore capitals and punctuation. Where a word looks wrong in a way that suggests Windows misheard a mispronounced word {{misheard}}, mark it type \"pronunciation\": wrong = what Windows wrote, right = the word they meant, why = one plain tip on how to say that sound. Only use \"pronunciation\" when mishearing is the likely cause; real grammar mistakes keep their normal type.\nSpeech recognition also merges words that {{name}} speakers naturally link in fast speech {{merged}}. That is normal connected speech, NOT a mistake: never mark merged words, missing spaces, or short words like {{swallowed}} that recognition swallowed. Read the message as what the learner most likely said, and only mark real grammar or vocabulary errors, or \"pronunciation\" when a single word itself was clearly misheard.";
    private static final String ALTS = "The recognizer's other guesses for this same speech (use them to work out what was really said): ";
    private static final String A1 = ": max 2 short sentences, mostly present tense, easy words, but always in the speaking style above";
    private static final String A2 = ": max 3 short sentences, in the speaking style above";
    private static final String VOICE_HEAD = "How the partner talks (this matters as much as the marking): \"";
    private static final String SWITCHED = "The learner has JUST SWITCHED the partner's style to \"{{label}}\". The partner's earlier lines below were in a different style: do not copy their tone. From this reply on, speak clearly in the new style, so the change is obvious straight away.";
    private static final String STAY = "Stay in this style in every reply, even if the scenario feels formal.";
    private static final String ASK_EVERY_TURN = "React to what they said, then ask ONE easy question that moves toward the goal.";
    private static final String ASK_SOMETIMES = "React to what they said and keep moving toward the goal; ask a question only when a real person would, so the learner still has something to answer most turns.";
    private static final String PROFILE_HEAD = "How locals in this dialect really talk. Use these the way a local would, where they fit (one or two per reply, never forced), answer greetings with the reply locals expect, and follow them in \"natural\" too:";

    private static final String MARK = template("conversation-mark.txt");
    private static final String REVIEW = template("conversation-review.txt");
    private static final Pattern PLACEHOLDER = Pattern.compile("\\{\\{(\\w+)}}");

    private ConversationPrompts() {
    }

    /**
     * Marks the learner's last message and plays the partner's next line, in one call.
     *
     * @param turns the conversation up to and including the message to mark (the last turn, the learner's)
     * @param level "A1" or "A2"
     * @param hints word-bank checks on the last message (see {@link WordBankHints})
     * @param profile how locals talk in the style's dialect, or null
     */
    public static String mark(List<ChatTurn> turns, ConversationScene scene, TalkStyle style, String level, String learnerFocus,
                              List<String> hints, PromptLanguage language, SpeechProfile profile) {
        String name = language.name();
        ChatTurn last = turns.get(turns.size() - 1);
        long n = turns.stream().filter(ChatTurn::isLearner).count();
        String recent = turns.subList(Math.max(0, turns.size() - RECENT_TURNS), turns.size()).stream()
                .map(t -> t.isLearner() ? "Learner: " + t.text() : scene.partner() + ": " + t.nl())
                .collect(Collectors.joining("\n"));
        List<String> alts = last.alts();
        String spoken = !last.voice() ? "" : "\n" + fill(SPOKEN, Map.of("name", name, "misheard", language.misheard(),
                "merged", language.merged(), "swallowed", language.swallowed()))
                + (alts.size() > 1
                        ? "\n" + ALTS + alts.subList(1, alts.size()).stream().map(a -> "\"" + a + "\"").collect(Collectors.joining(", "))
                        : "");
        // The level limits how MUCH the partner says, not how it sounds: the style's particles, reactions and expressions stay.
        String partnerLevel = "A1".equals(level) ? "A1 " + name + A1 : "A2 " + name + A2;
        // A switch of style mid-conversation: the partner's earlier lines (in the history) were in another style.
        String before = lastPartnerStyle(turns);
        boolean switched = before != null && !before.equals(style.id());
        String voice = VOICE_HEAD + style.label() + "\". " + style.rule() + "\n"
                + (switched ? fill(SWITCHED, Map.of("label", style.label())) : STAY);
        String questions = style.asksEveryTurn() ? ASK_EVERY_TURN : ASK_SOMETIMES;

        return fill(MARK, Map.ofEntries(
                Map.entry("name", name),
                Map.entry("variety", language.variety()),
                Map.entry("sceneRole", scene.role()),
                Map.entry("voice", voice),
                Map.entry("sceneGoal", scene.goal()),
                Map.entry("n", Long.toString(n)),
                Map.entry("max", Integer.toString(MAX_MESSAGES)),
                Map.entry("nearEnd", Integer.toString(MAX_MESSAGES - 2)),
                Map.entry("learnerFocus", learnerFocus),
                Map.entry("spoken", spoken),
                Map.entry("recent", recent),
                Map.entry("lastText", last.text()),
                Map.entry("hintsLine", hints.isEmpty() ? "" : "Word-bank checks found (verify, and include if real): " + String.join("; ", hints)),
                Map.entry("native", language.nativeSpeaker()),
                Map.entry("level", level),
                Map.entry("naturalVersion", style.naturalVersion()),
                Map.entry("issueTypes", String.join(", ", language.issueTypes())),
                Map.entry("rules", language.rules()),
                Map.entry("styleLabel", style.label()),
                Map.entry("profileBlock", profile == null ? "" : profileForPrompt(profile) + "\n"),
                Map.entry("partnerLevel", partnerLevel),
                Map.entry("questions", questions),
                Map.entry("jsonNote", "Dutch".equals(name) ? ""
                        : " (keep every key exactly as written: \"nl\" holds the partner's reply in " + name + ", \"en\" its English)")));
    }

    /** The end-of-conversation review: how it went, what went well, and the mistake patterns to drill. */
    public static String review(List<ChatTurn> turns, ConversationScene scene, PromptLanguage language) {
        String lines = turns.stream().map(t -> {
            if (!t.isLearner()) {
                return scene.partner() + ": " + t.nl();
            }
            String line = "Learner" + (t.voice() ? " (spoken, via speech-to-text)" : "") + ": " + t.text();
            if (t.feedback() != null) {
                String issues = t.feedback().issues().stream()
                        .map(x -> x.type() + ": " + x.wrong() + " → " + x.right())
                        .collect(Collectors.joining("; "));
                line += "\n  corrected: " + t.feedback().corrected() + "\n  issues: " + (issues.isEmpty() ? "none" : issues);
            }
            return line;
        }).collect(Collectors.joining("\n"));
        return fill(REVIEW, Map.of("name", language.name(), "sceneGoal", scene.goal(), "lines", lines,
                "merged", language.merged(), "swallowed", language.swallowed()));
    }

    /**
     * How locals in a dialect really talk, for the partner's prompt, so replies sound like a real Cairene or Saudi and
     * the "natural" version of the learner's line follows the same habits.
     */
    static String profileForPrompt(SpeechProfile profile) {
        String sections = profile.sections().stream()
                .map(s -> s.title() + ": " + s.phrases().stream().map(ConversationPrompts::line).collect(Collectors.joining(" · ")))
                .collect(Collectors.joining("\n"));
        String habits = profile.habits().stream().map(h -> "- " + h).collect(Collectors.joining("\n"));
        return PROFILE_HEAD + "\n" + profile.summary() + "\n" + habits + "\n" + sections;
    }

    /** A phrase as one prompt line: "صباح الخير → صباح النور (Good morning; ...)". */
    private static String line(LocalPhrase phrase) {
        String reply = isSet(phrase.reply()) ? " → " + phrase.reply() : "";
        String note = isSet(phrase.note()) ? "; " + phrase.note() : "";
        return phrase.text() + reply + " (" + phrase.meaning() + note + ")";
    }

    /** The style of the partner's latest line that has one, or null. */
    static String lastPartnerStyle(List<ChatTurn> turns) {
        for (int i = turns.size() - 1; i >= 0; i--) {
            ChatTurn turn = turns.get(i);
            if (!turn.isLearner() && isSet(turn.style())) {
                return turn.style();
            }
        }
        return null;
    }

    private static boolean isSet(String value) {
        return value != null && !value.isEmpty();
    }

    /**
     * Fills {@code {{name}}} placeholders in one pass, so a value that itself contains "{{…}}" (the learner can type
     * anything) is never filled in again.
     */
    static String fill(String template, Map<String, String> values) {
        Matcher m = PLACEHOLDER.matcher(template);
        StringBuilder out = new StringBuilder();
        while (m.find()) {
            String value = values.get(m.group(1));
            if (value == null) {
                throw new IllegalStateException("No value for {{" + m.group(1) + "}}");
            }
            m.appendReplacement(out, Matcher.quoteReplacement(value));
        }
        m.appendTail(out);
        return out.toString();
    }

    /** A prompt template from resources/prompts, with Windows line endings (a Git checkout on Windows) made plain and
     * an editor's final newline dropped. */
    private static String template(String file) {
        try (InputStream in = ConversationPrompts.class.getResourceAsStream("/prompts/" + file)) {
            if (in == null) {
                throw new IllegalStateException("Missing prompt template /prompts/" + file);
            }
            String text = new String(in.readAllBytes(), StandardCharsets.UTF_8).replace("\r\n", "\n");
            return text.endsWith("\n") ? text.substring(0, text.length() - 1) : text;   // an editor's final newline
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
