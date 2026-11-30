package dev.wordnomad.api.progress;

import dev.wordnomad.api.language.LanguagePair;
import dev.wordnomad.api.practice.PracticeService;
import dev.wordnomad.api.word.WordService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.List;

/**
 * Gathers the inputs for one language pair (known words, recent answers) and asks {@link ProgressCalculator}
 * for the level. Each pair has its own level: being A2 in Dutch says nothing about Spanish.
 * <p>
 * It also keeps the pair's floor: when a full tier (A1, A2) is reached it is stored, and from then on the level never
 * drops below it, even when words fade or accuracy dips. Steps above the floor (A1.2, A2.1) still come and go.
 */
@Service
public class ProgressService {

    private final WordService wordService;
    private final PracticeService practiceService;
    private final LevelFloorRepository floors;
    private final Clock clock;
    private final ProgressCalculator calculator = new ProgressCalculator(MilestoneLadder.DEFAULT);

    public ProgressService(WordService wordService, PracticeService practiceService, LevelFloorRepository floors, Clock clock) {
        this.wordService = wordService;
        this.practiceService = practiceService;
        this.floors = floors;
        this.clock = clock;
    }

    @Transactional
    public ProgressResult currentProgress(LanguagePair pair) {
        List<AttemptSnapshot> attempts = practiceService.since(pair, SkillScore.WINDOW).stream()
                .map(a -> new AttemptSnapshot(a.getMode(), a.getLevel(), a.isCorrect(), a.getAttemptedAt()))
                .toList();
        Instant now = clock.instant();
        LevelFloor floor = floors.findIn(pair).orElse(null);
        ProgressResult result = calculator.calculate(wordService.countKnownWords(pair), attempts, now, floor == null ? null : floor.getTier());
        raiseFloor(pair, floor, result.current(), now);
        return result;
    }

    /** Stores a newly reached full tier, so the level can't fall below it later. */
    private void raiseFloor(LanguagePair pair, LevelFloor floor, Milestone current, Instant now) {
        if (!current.isTier() || calculator.rank(current.tag()) == 0) {
            return; // A0 needs no floor, and steps like A1.2 don't set one
        }
        if (floor == null) {
            floors.save(new LevelFloor(LevelFloorRepository.keyOf(pair), current.tag(), now));
        } else if (calculator.rank(current.tag()) > calculator.rank(floor.getTier())) {
            floor.raiseTo(current.tag(), now);
        }
    }
}
