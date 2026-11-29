package dev.wordnomad.api.language;

import dev.wordnomad.api.common.error.ApiException;
import org.springframework.http.HttpStatus;

/** A well-formed pair the server is not configured for, e.g. en-GB → ja-JP. Becomes HTTP 404. */
public class UnsupportedLanguagePairException extends ApiException {

    public UnsupportedLanguagePairException(String source, String target) {
        super(HttpStatus.NOT_FOUND, "Learning " + target + " from " + source + " is not available. "
                + "See GET /api/languages for the supported pairs.");
    }
}
