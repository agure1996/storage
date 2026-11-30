package dev.wordnomad.api.claude.check;

import dev.wordnomad.api.common.error.BadRequestException;

import java.text.Normalizer;
import java.util.regex.Pattern;

/**
 * Cleans text before it goes anywhere near Claude, and Claude's answer before it goes back to the browser.
 * <ul>
 *   <li>Unicode is normalised (NFC), so the same letters always look the same to the model and to the diff.</li>
 *   <li>Control characters, and the invisible "format" characters used to disguise text (bidi overrides such as
 *       U+202E, zero-width spaces, the byte-order mark), are removed. The zero-width joiner and non-joiner stay:
 *       Arabic and Persian writing use them.</li>
 *   <li>{@code <} and {@code >} are removed from the learner's text, so it can't close the {@code <text>} tags that
 *       wall it off from the instructions (see {@link CheckPrompt}).</li>
 *   <li>Runs of whitespace become one space.</li>
 * </ul>
 */
public final class CheckText {

    /** At most this many characters (code points) after cleaning: a sentence or two, not an essay. */
    public static final int MAX_LENGTH = 280;

    /** Control characters (Cc) and format characters (Cf), except the zero-width non-joiner and joiner. */
    private static final Pattern INVISIBLE = Pattern.compile("[\\p{Cc}\\p{Cf}&&[^\\u200C\\u200D]]");
    private static final Pattern ANGLE_BRACKETS = Pattern.compile("[<>\\uFF1C\\uFF1E]");
    private static final Pattern WHITESPACE = Pattern.compile("\\s+");
    private static final Pattern LETTER = Pattern.compile("\\p{L}");

    private CheckText() {
    }

    /**
     * The learner's text, cleaned and checked.
     *
     * @throws BadRequestException when nothing is left, it has no letters, or it is longer than {@link #MAX_LENGTH}
     */
    public static String learnerText(String raw) {
        String clean = ANGLE_BRACKETS.matcher(tidy(raw)).replaceAll("");
        clean = WHITESPACE.matcher(clean).replaceAll(" ").strip();
        if (clean.isEmpty() || !LETTER.matcher(clean).find()) {
            throw new BadRequestException("Type a word or a sentence to check.");
        }
        if (clean.codePointCount(0, clean.length()) > MAX_LENGTH) {
            throw new BadRequestException("That's too long to check: at most " + MAX_LENGTH + " characters.");
        }
        return clean;
    }

    /** A field from Claude's answer: cleaned the same way (brackets allowed) and cut to {@code max} characters. */
    public static String answer(String raw, int max) {
        String clean = WHITESPACE.matcher(tidy(raw)).replaceAll(" ").strip();
        if (clean.codePointCount(0, clean.length()) <= max) {
            return clean;
        }
        return clean.substring(0, clean.offsetByCodePoints(0, max)).strip() + "…";
    }

    /**
     * Text from the browser made safe to put in a prompt, without otherwise changing it: Unicode normalised, invisible
     * and control characters removed, line breaks and tabs made spaces. (Gesprek's turns; see {@link #learnerText}
     * for the sentence check, which also tidies spacing and drops angle brackets.)
     */
    public static String plain(String raw) {
        return tidy(raw);
    }

    /** Whitespace-insensitive equality: did Claude change anything? */
    public static boolean same(String a, String b) {
        return WHITESPACE.matcher(a).replaceAll(" ").strip().equals(WHITESPACE.matcher(b).replaceAll(" ").strip());
    }

    private static String tidy(String raw) {
        if (raw == null) {
            return "";
        }
        String normalised = Normalizer.normalize(raw, Normalizer.Form.NFC);
        // Line breaks and tabs are control characters too: make them spaces first so words don't run together.
        return INVISIBLE.matcher(normalised.replace('\n', ' ').replace('\r', ' ').replace('\t', ' ')).replaceAll("");
    }
}
