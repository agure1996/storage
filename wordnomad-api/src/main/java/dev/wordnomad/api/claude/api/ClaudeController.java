package dev.wordnomad.api.claude.api;

import dev.wordnomad.api.claude.ClaudeService;
import dev.wordnomad.api.claude.check.SentenceCheckService;
import dev.wordnomad.api.claude.conversation.ConversationClaudeService;
import dev.wordnomad.api.generated.api.ClaudeApi;
import dev.wordnomad.api.generated.model.CompletionResponseDto;
import dev.wordnomad.api.generated.model.ConversationMarkRequestDto;
import dev.wordnomad.api.generated.model.ConversationReviewRequestDto;
import dev.wordnomad.api.generated.model.SentenceCheckDto;
import dev.wordnomad.api.generated.model.SentenceCheckRequestDto;
import dev.wordnomad.api.generated.model.UsageDto;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/**
 * Implements the "Claude" part of the contract: the upstream side of the proxy (browser → us).
 * The downstream side (us → Anthropic) lives in {@code claude.client}.
 */
@RestController
public class ClaudeController implements ClaudeApi {

    private final ClaudeService claudeService;
    private final SentenceCheckService sentenceChecks;
    private final ConversationClaudeService conversations;

    public ClaudeController(ClaudeService claudeService, SentenceCheckService sentenceChecks, ConversationClaudeService conversations) {
        this.claudeService = claudeService;
        this.sentenceChecks = sentenceChecks;
        this.conversations = conversations;
    }

    @Override
    public ResponseEntity<CompletionResponseDto> markMessage(String source, String target, ConversationMarkRequestDto request) {
        return ResponseEntity.ok(ClaudeApiMapper.toDto(conversations.mark(source, target, request.getScene(), request.getStyle(),
                request.getLevel(), request.getModel(), ClaudeApiMapper.toTurns(request.getTurns()))));
    }

    @Override
    public ResponseEntity<CompletionResponseDto> reviewConversation(String source, String target, ConversationReviewRequestDto request) {
        return ResponseEntity.ok(ClaudeApiMapper.toDto(conversations.review(source, target, request.getScene(), request.getModel(),
                ClaudeApiMapper.toTurns(request.getTurns()))));
    }

    @Override
    public ResponseEntity<SentenceCheckDto> checkSentence(String source, String target, SentenceCheckRequestDto request) {
        return ResponseEntity.ok(ClaudeApiMapper.toDto(
                sentenceChecks.check(source, target, request.getText(), request.getDialect(), request.getModel())));
    }

    @Override
    public ResponseEntity<UsageDto> getClaudeUsage() {
        return ResponseEntity.ok(ClaudeApiMapper.toDto(claudeService.usageThisMonth()));
    }
}
