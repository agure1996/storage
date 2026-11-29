package dev.wordnomad.api.claude.conversation;

import dev.wordnomad.api.claude.ClaudeCompletion;
import dev.wordnomad.api.claude.ClaudePrompt;
import dev.wordnomad.api.claude.ClaudeService;
import dev.wordnomad.api.common.error.BadRequestException;
import dev.wordnomad.api.content.ConversationGuide;
import dev.wordnomad.api.content.ConversationScene;
import dev.wordnomad.api.content.CourseContentService;
import dev.wordnomad.api.content.SpeechProfile;
import dev.wordnomad.api.content.TalkStyle;
import dev.wordnomad.api.language.LanguageCatalog;
import dev.wordnomad.api.language.LanguagePair;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Service;

/**
 * Gesprek's Claude calls, with the prompt built here: the browser names the scene and the style, gives the level and
 * the turns, and gets Claude's answer back to read itself. Budget, model allow-list and cost go through
 * {@link ClaudeService} as for every call.
 */
@Service
public class ConversationClaudeService {

    /** Output limits for Dutch; other languages scale them (see {@link PromptLanguage#scaled}). */
    static final int MARK_TOKENS = 800;
    static final int REVIEW_TOKENS = 1000;
    private static final Set<String> LEVELS = Set.of("A1", "A2");

    private final LanguageCatalog catalog;
    private final CourseContentService content;
    private final ClaudeService claude;
    private final ConversationRateLimiter limiter;

    public ConversationClaudeService(LanguageCatalog catalog, CourseContentService content, ClaudeService claude,
                                     ConversationRateLimiter limiter) {
        this.catalog = catalog;
        this.content = content;
        this.claude = claude;
        this.limiter = limiter;
    }

    /** Marks the learner's last message and plays the partner's next line. */
    public ClaudeCompletion mark(String source, String target, String sceneId, String styleId, String level, String model,
                                 List<ChatTurn> turns) {
        LanguagePair pair = catalog.require(source, target);
        ConversationGuide guide = content.conversation(pair);
        ConversationScene scene = scene(guide, sceneId);
        TalkStyle style = guide.styles().stream().filter(s -> s.id().equals(styleId)).findFirst()
                .orElseThrow(() -> new BadRequestException("Unknown speaking style '" + styleId + "'."));
        if (!LEVELS.contains(level)) {
            throw new BadRequestException("level must be A1 or A2.");
        }
        List<ChatTurn> clean = ChatTurns.forMarking(turns);
        limiter.acquire();

        PromptLanguage language = PromptLanguage.forCode(pair.target().value());
        SpeechProfile profile = style.dialect() == null ? null
                : guide.profiles().stream().filter(p -> p.dialect().equals(style.dialect())).findFirst().orElse(null);
        List<String> hints = WordBankHints.of(clean.get(clean.size() - 1).text(), content.wordBank(pair));
        String prompt = ConversationPrompts.mark(clean, scene, style, level, guide.learnerFocus(), hints, language, profile);
        return claude.complete(new ClaudePrompt(prompt, language.scaled(MARK_TOKENS), model, "mark"));
    }

    /** Reviews the whole conversation: how it went, what went well, the mistake patterns to drill. */
    public ClaudeCompletion review(String source, String target, String sceneId, String model, List<ChatTurn> turns) {
        LanguagePair pair = catalog.require(source, target);
        ConversationScene scene = scene(content.conversation(pair), sceneId);
        List<ChatTurn> clean = ChatTurns.forReview(turns);
        limiter.acquire();

        PromptLanguage language = PromptLanguage.forCode(pair.target().value());
        return claude.complete(new ClaudePrompt(ConversationPrompts.review(clean, scene, language),
                language.scaled(REVIEW_TOKENS), model, "review"));
    }

    private static ConversationScene scene(ConversationGuide guide, String sceneId) {
        return guide.scenes().stream().filter(s -> s.id().equals(sceneId)).findFirst()
                .orElseThrow(() -> new BadRequestException("Unknown scene '" + sceneId + "'."));
    }
}
