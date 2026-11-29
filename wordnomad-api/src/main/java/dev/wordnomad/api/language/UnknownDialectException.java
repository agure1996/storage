package dev.wordnomad.api.language;

import dev.wordnomad.api.common.error.ApiException;
import org.springframework.http.HttpStatus;

/** A request asked for a dialect the language isn't taught with, e.g. ar-MA for Arabic. Becomes HTTP 400. */
public class UnknownDialectException extends ApiException {

    public UnknownDialectException(LanguageCode language, String locale) {
        super(HttpStatus.BAD_REQUEST, language + " has no dialect " + locale + ". See GET /api/languages for its dialects.");
    }
}
