package dev.wordnomad.api.claude.conversation;

import java.util.List;
import java.util.Locale;

/**
 * The language-specific wording of Gesprek's prompts. The scenes, styles and learner focus come from the course
 * content; this holds the few lines the prompts themselves say about the language.
 *
 * @param tokenScale how many more output tokens this language needs than Dutch for the same answer (Arabic script
 *                   takes roughly 2-3 times as many, so with Dutch's limits Claude's JSON gets cut off)
 */
public record PromptLanguage(String name, String variety, String nativeSpeaker, List<String> issueTypes, String rules,
                             String misheard, String merged, String swallowed, double tokenScale) {

    public static final PromptLanguage DUTCH = new PromptLanguage(
            "Dutch",
            "Netherlands Dutch",
            "a native speaker from the Netherlands",
            List.of("word order", "verb", "spelling", "de/het", "word choice", "english", "pronunciation", "capital", "other"),
            "",
            "(e.g. \"hyse\" for \"huis\", \"ik pen\" for \"ik ben\")",
            "(\"iketen\" = \"ik eet een\", \"wileten\" = \"wil een\")",
            "een/het/de",
            1);

    public static final PromptLanguage ARABIC = new PromptLanguage(
            "Arabic",
            "Gulf Arabic (Khaleeji, as spoken between Saudi Arabia and the UAE), learnt side by side with Modern Standard Arabic",
            "a native speaker from the Gulf (Saudi Arabia or the UAE) in everyday speech",
            List.of("word order", "verb", "gender", "spelling", "word choice", "english", "pronunciation", "other"),
            "- The learner types with an on-screen Arabic keyboard and may leave out vowel marks (harakat); that is never a "
                    + "mistake. They may also write Latin transliteration (Arabizi, e.g. \"shlonak\", \"3\" for ع): accept it, and "
                    + "always give \"corrected\" and \"natural\" in Arabic script without harakat.\n"
                    + "- Both Gulf Arabic and Modern Standard Arabic are correct. Never mark a correct Khaleeji word as wrong because "
                    + "MSA says it differently, or the other way round; a mix of the two is fine at this level.\n"
                    + "- Use \"gender\" for masculine/feminine agreement mistakes (verb, adjective, pronoun, or addressing a man/woman), "
                    + "and \"spelling\" for wrong letters such as ة/ه, ى/ي, hamza seats, or ض/ظ.\n"
                    + "- Reply with the partner's line in Arabic script without harakat, and Khaleeji rather than MSA unless the "
                    + "speaking style says otherwise.",
            "(e.g. a ح heard as ه, or ع dropped)",
            "(a short word such as و \"and\" or ال \"the\" joined to the next word)",
            "و/ال/في",
            2.5);

    /** The wording for a target language code such as "nl-NL" or "ar-SA". Unknown languages fall back to Dutch. */
    public static PromptLanguage forCode(String code) {
        return code.toLowerCase(Locale.ROOT).startsWith("ar") ? ARABIC : DUTCH;
    }

    /** An output limit scaled for this language, e.g. 800 for Dutch marking becomes 2000 for Arabic. */
    public int scaled(int dutchTokens) {
        return (int) Math.round(dutchTokens * tokenScale);
    }
}
