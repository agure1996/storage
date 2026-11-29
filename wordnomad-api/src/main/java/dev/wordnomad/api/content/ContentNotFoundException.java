package dev.wordnomad.api.content;

import dev.wordnomad.api.common.error.ApiException;
import dev.wordnomad.api.language.LanguagePair;
import org.springframework.http.HttpStatus;

/** The pair is supported, but nobody has written this piece of content for it yet. Becomes HTTP 404. */
public class ContentNotFoundException extends ApiException {

    public ContentNotFoundException(LanguagePair pair, ContentFile file) {
        super(HttpStatus.NOT_FOUND, "No " + file.description() + " for " + pair + " yet.");
    }
}
