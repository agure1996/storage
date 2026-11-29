package dev.wordnomad.api.practice.api;

import dev.wordnomad.api.common.api.ApiTimes;
import dev.wordnomad.api.generated.model.AttemptDto;
import dev.wordnomad.api.generated.model.ContentLevelDto;
import dev.wordnomad.api.generated.model.PracticeModeDto;
import dev.wordnomad.api.practice.ContentLevel;
import dev.wordnomad.api.practice.PracticeAttempt;
import dev.wordnomad.api.practice.PracticeMode;

/** Converts between practice domain objects and the generated contract models. Enums map by name. */
final class PracticeApiMapper {

    private PracticeApiMapper() {
    }

    static AttemptDto toDto(PracticeAttempt attempt) {
        return new AttemptDto(attempt.getId(),
                PracticeModeDto.valueOf(attempt.getMode().name()),
                ContentLevelDto.valueOf(attempt.getLevel().name()),
                attempt.isCorrect(),
                ApiTimes.utc(attempt.getAttemptedAt()));
    }

    static PracticeMode toDomain(PracticeModeDto mode) {
        return PracticeMode.valueOf(mode.name());
    }

    static ContentLevel toDomain(ContentLevelDto level) {
        return ContentLevel.valueOf(level.name());
    }
}
