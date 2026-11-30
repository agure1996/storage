package dev.wordnomad.api.progress;

import dev.wordnomad.api.language.LanguagePair;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface LevelFloorRepository extends JpaRepository<LevelFloor, String> {

    /** The key a pair is stored under: "en-GB>nl-NL". */
    static String keyOf(LanguagePair pair) {
        return pair.source().value() + ">" + pair.target().value();
    }

    default Optional<LevelFloor> findIn(LanguagePair pair) {
        return findById(keyOf(pair));
    }
}
