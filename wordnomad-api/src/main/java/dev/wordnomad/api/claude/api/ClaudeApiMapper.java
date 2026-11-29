package dev.wordnomad.api.claude.api;

import dev.wordnomad.api.claude.ClaudeCompletion;
import dev.wordnomad.api.claude.ClaudeUsage;
import dev.wordnomad.api.claude.check.SentenceCheck;
import dev.wordnomad.api.claude.conversation.ChatTurn;
import dev.wordnomad.api.generated.model.ChatTurnDto;
import dev.wordnomad.api.generated.model.CheckedWordDto;
import dev.wordnomad.api.generated.model.CompletionResponseDto;
import dev.wordnomad.api.generated.model.SentenceCheckDto;
import dev.wordnomad.api.generated.model.TurnFeedbackDto;
import dev.wordnomad.api.generated.model.UsageDto;
import java.util.List;

/** Converts between the Claude proxy's domain records and the generated contract models. */
final class ClaudeApiMapper {

    private ClaudeApiMapper() {
    }

    /** Gesprek's turns as sent; {@code ChatTurns} cleans and checks them. */
    static List<ChatTurn> toTurns(List<ChatTurnDto> turns) {
        return turns == null ? List.of() : turns.stream().map(ClaudeApiMapper::toTurn).toList();
    }

    private static ChatTurn toTurn(ChatTurnDto t) {
        if ("them".equals(t.getRole())) {
            return ChatTurn.partner(t.getNl(), t.getStyle());
        }
        return ChatTurn.learner(t.getText(), Boolean.TRUE.equals(t.getVoice()), t.getAlts(), toFeedback(t.getFeedback()));
    }

    private static ChatTurn.Feedback toFeedback(TurnFeedbackDto feedback) {
        if (feedback == null) {
            return null;
        }
        return new ChatTurn.Feedback(feedback.getCorrected(), feedback.getIssues() == null ? List.of()
                : feedback.getIssues().stream().map(i -> new ChatTurn.Issue(i.getType(), i.getWrong(), i.getRight())).toList());
    }

    static CompletionResponseDto toDto(ClaudeCompletion completion) {
        return new CompletionResponseDto(completion.text(), completion.model(), completion.inputTokens(),
                completion.outputTokens(), completion.costUsd(), completion.monthSpendUsd(), completion.monthlyBudgetUsd())
                .stopReason(completion.stopReason());
    }

    static UsageDto toDto(ClaudeUsage usage) {
        return new UsageDto(usage.month(), usage.spentUsd(), usage.budgetUsd(), usage.calls(), usage.configured());
    }

    static SentenceCheckDto toDto(SentenceCheck check) {
        return new SentenceCheckDto()
                .original(check.original())
                .corrected(check.corrected())
                .changed(check.changed())
                .reason(check.reason())
                .translation(check.translation())
                .words(check.words().stream().map(w -> new CheckedWordDto().word(w.word()).meaning(w.meaning())).toList())
                .model(check.model())
                .costUsd(check.costUsd())
                .monthSpendUsd(check.monthSpendUsd())
                .monthlyBudgetUsd(check.monthlyBudgetUsd());
    }
}
