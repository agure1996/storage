package dev.wordnomad.api.word.api;

import dev.wordnomad.api.common.api.ApiTimes;
import dev.wordnomad.api.generated.model.WordBandDto;
import dev.wordnomad.api.generated.model.WordDto;
import dev.wordnomad.api.generated.model.WordStatsDto;
import dev.wordnomad.api.word.WordStats;
import dev.wordnomad.api.word.WordView;

/** Converts word domain objects to the generated contract models. No logic beyond copying fields. */
final class WordApiMapper {

    private WordApiMapper() {
    }

    static WordDto toDto(WordView word) {
        return new WordDto(word.id(), word.text(), word.currentScore(), WordBandDto.fromValue(word.band().name()),
                ApiTimes.utc(word.lastUsedAt()), word.correctCount(), word.wrongCount())
                .translation(word.translation())
                .note(word.note());
    }

    static WordStatsDto toDto(WordStats stats) {
        return new WordStatsDto(stats.strong(), stats.ok(), stats.fading(), stats.lost(), stats.known(), stats.total());
    }
}
