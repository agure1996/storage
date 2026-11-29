package dev.wordnomad.api.content;

import java.util.List;

/** Where the verb goes: the rules, colour-coded examples, and sentences to build yourself. */
public record WordOrderGuide(List<WordOrderRule> rules, List<WordOrderExample> examples, List<WordOrderTask> tasks) {

    public WordOrderGuide {
        rules = List.copyOf(rules);
        examples = List.copyOf(examples);
        tasks = List.copyOf(tasks);
    }
}
