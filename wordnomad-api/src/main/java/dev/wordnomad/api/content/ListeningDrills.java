package dev.wordnomad.api.content;

import java.util.List;

/**
 * The short drills shown beside the listening dialogues: short/long vowel pairs, the numbers 1 to 10 and how
 * word order works. Written for one language pair, because the tips compare with the learner's own language.
 */
public record ListeningDrills(List<VowelPair> vowelPairs, List<NumberWord> numbers, WordOrderGuide wordOrder) {

    public ListeningDrills {
        vowelPairs = List.copyOf(vowelPairs);
        numbers = List.copyOf(numbers);
        if (wordOrder == null) {
            throw new IllegalArgumentException("wordOrder must not be missing");
        }
    }
}
