package dev.wordnomad.api.language;

import java.util.regex.Pattern;

/**
 * A BCP-47 language tag such as {@code nl-NL} or {@code en-GB}. Always well-formed once created,
 * so code that receives a {@code LanguageCode} never has to re-check it.
 */
public record LanguageCode(String value) {

    private static final Pattern FORMAT = Pattern.compile("[a-z]{2,3}-[A-Z]{2}");

    public LanguageCode {
        if (value == null || !FORMAT.matcher(value).matches()) {
            throw new IllegalArgumentException("'" + value + "' is not a language code like nl-NL or en-GB.");
        }
    }

    public static LanguageCode of(String value) {
        return new LanguageCode(value);
    }

    @Override
    public String toString() {
        return value;
    }
}
