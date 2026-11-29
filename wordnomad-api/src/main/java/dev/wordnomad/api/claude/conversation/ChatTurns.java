package dev.wordnomad.api.claude.conversation;

import dev.wordnomad.api.claude.check.CheckText;
import dev.wordnomad.api.common.error.BadRequestException;
import java.util.List;

/**
 * Checks and cleans the turns the browser sends before they go into a prompt: no invisible or control characters,
 * nothing longer than Gesprek ever writes, no more turns than a conversation has. Anything outside that is refused
 * (400) before Claude is called.
 */
public final class ChatTurns {

    /** The opening line, 8 messages and 8 replies, with room to spare. */
    static final int MAX_TURNS = 24;
    static final int MAX_TEXT = 500;
    static final int MAX_PARTNER = 800;
    static final int MAX_ALTS = 5;
    static final int MAX_ISSUES = 8;
    static final int MAX_ISSUE_PART = 200;

    private ChatTurns() {
    }

    /** The turns up to the message to mark: the last one is the learner's, and there are at most 8 of theirs. */
    public static List<ChatTurn> forMarking(List<ChatTurn> turns) {
        List<ChatTurn> clean = cleaned(turns);
        if (!clean.get(clean.size() - 1).isLearner()) {
            throw new BadRequestException("The last turn must be the learner's message to mark.");
        }
        if (clean.stream().filter(ChatTurn::isLearner).count() > ConversationPrompts.MAX_MESSAGES) {
            throw new BadRequestException("A conversation has at most " + ConversationPrompts.MAX_MESSAGES + " messages.");
        }
        return clean;
    }

    /** The whole conversation for the review: at least one message of the learner's. */
    public static List<ChatTurn> forReview(List<ChatTurn> turns) {
        List<ChatTurn> clean = cleaned(turns);
        if (clean.stream().noneMatch(ChatTurn::isLearner)) {
            throw new BadRequestException("There is nothing of the learner's to review.");
        }
        return clean;
    }

    private static List<ChatTurn> cleaned(List<ChatTurn> turns) {
        if (turns == null || turns.isEmpty() || turns.size() > MAX_TURNS) {
            throw new BadRequestException("Send between 1 and " + MAX_TURNS + " turns.");
        }
        return turns.stream().map(ChatTurns::cleaned).toList();
    }

    private static ChatTurn cleaned(ChatTurn turn) {
        if (!turn.isLearner()) {
            String style = turn.style() == null || turn.style().isBlank() ? null : turn.style();
            if (style != null && !style.matches("[a-z0-9-]{1,40}")) {
                throw new BadRequestException("Unknown speaking style on a partner line.");
            }
            return ChatTurn.partner(required(turn.nl(), MAX_PARTNER, "partner line"), style);
        }
        if (turn.alts().size() > MAX_ALTS) {
            throw new BadRequestException("At most " + MAX_ALTS + " speech guesses per message.");
        }
        List<String> alts = turn.alts().stream().map(a -> required(a, MAX_TEXT, "speech guess")).toList();
        ChatTurn.Feedback feedback = turn.feedback() == null ? null : cleaned(turn.feedback());
        return ChatTurn.learner(required(turn.text(), MAX_TEXT, "message"), turn.voice(), alts, feedback);
    }

    private static ChatTurn.Feedback cleaned(ChatTurn.Feedback feedback) {
        if (feedback.issues().size() > MAX_ISSUES) {
            throw new BadRequestException("At most " + MAX_ISSUES + " issues per message.");
        }
        return new ChatTurn.Feedback(optional(feedback.corrected(), MAX_TEXT + 100, "correction"),
                feedback.issues().stream().map(i -> new ChatTurn.Issue(optional(i.type(), 40, "issue type"),
                        optional(i.wrong(), MAX_ISSUE_PART, "issue"), optional(i.right(), MAX_ISSUE_PART, "issue"))).toList());
    }

    private static String required(String raw, int max, String what) {
        String clean = optional(raw, max, what);
        if (clean.isBlank()) {
            throw new BadRequestException("An empty " + what + ".");
        }
        return clean;
    }

    /** Cleaned, without changing anything a prompt would show (see {@link CheckText#plain}); at most {@code max} long. */
    private static String optional(String raw, int max, String what) {
        // """ would end the quoted message in the marking prompt early: make it one quote
        String clean = CheckText.plain(raw).replace("\"\"\"", "\"");
        if (clean.codePointCount(0, clean.length()) > max) {
            throw new BadRequestException("A " + what + " longer than " + max + " characters.");
        }
        return clean;
    }
}
