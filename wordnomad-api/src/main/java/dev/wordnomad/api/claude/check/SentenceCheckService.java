package dev.wordnomad.api.claude.check;

import dev.wordnomad.api.claude.ClaudeCompletion;
import dev.wordnomad.api.claude.ClaudePrompt;
import dev.wordnomad.api.claude.ClaudeService;
import dev.wordnomad.api.language.Dialect;
import dev.wordnomad.api.language.Language;
import dev.wordnomad.api.language.LanguageCatalog;
import dev.wordnomad.api.language.LanguagePair;
import dev.wordnomad.api.language.UnknownDialectException;
import org.springframework.stereotype.Service;

/**
 * Checks one short text for the pronunciation page (Uitspraak): clean it, limit the rate, build the prompt here,
 * send it through {@link ClaudeService} (budget check, model allow-list, cost recorded as purpose "check"), then read
 * and clean the answer.
 */
@Service
public class SentenceCheckService {

    /** Output limits: a check is short; Arabic needs about 2.5× the tokens of Dutch for the same answer. */
    static final int MAX_TOKENS = 700;
    static final int MAX_TOKENS_ARABIC = 1500;

    private final LanguageCatalog catalog;
    private final ClaudeService claude;
    private final CheckRateLimiter limiter;

    public SentenceCheckService(LanguageCatalog catalog, ClaudeService claude, CheckRateLimiter limiter) {
        this.catalog = catalog;
        this.claude = claude;
        this.limiter = limiter;
    }

    /**
     * @param dialectLocale the dialect to accept, e.g. "ar-EG"; null for the language's default one (if it has any)
     * @param model         one of the allowed models, or null for the default
     */
    public SentenceCheck check(String source, String target, String text, String dialectLocale, String model) {
        LanguagePair pair = catalog.require(source, target);
        String clean = CheckText.learnerText(text);
        Language learning = catalog.language(pair.target()).orElseThrow();
        String dialect = dialectOf(learning, dialectLocale);
        limiter.acquire();

        String prompt = CheckPrompt.build(clean, pair.target().value(), pair.source().value(), dialect);
        int maxTokens = pair.target().value().startsWith("ar") ? MAX_TOKENS_ARABIC : MAX_TOKENS;
        ClaudeCompletion reply = claude.complete(new ClaudePrompt(prompt, maxTokens, model, "check"));

        SentenceCheck.Answer answer = CheckReplyReader.read(reply.text(), reply.stopReason(), clean);
        return new SentenceCheck(clean, answer.corrected(), !CheckText.same(clean, answer.corrected()), answer.reason(),
                answer.translation(), answer.words(), reply.model(), reply.costUsd(), reply.monthSpendUsd(),
                reply.monthlyBudgetUsd());
    }

    /** The dialect's name for the prompt: the one asked for, else the default; null for a language without dialects. */
    private static String dialectOf(Language language, String locale) {
        if (locale == null || locale.isBlank()) {
            return language.defaultDialect().map(Dialect::name).orElse(null);
        }
        return language.dialect(locale).map(Dialect::name)
                .orElseThrow(() -> new UnknownDialectException(language.code(), locale));
    }
}
