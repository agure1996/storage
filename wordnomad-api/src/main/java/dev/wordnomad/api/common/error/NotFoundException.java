package dev.wordnomad.api.common.error;

import org.springframework.http.HttpStatus;

/** Thrown when a requested record does not exist. Becomes HTTP 404. */
public class NotFoundException extends ApiException {

    public NotFoundException(String thing, Object id) {
        super(HttpStatus.NOT_FOUND, thing + " '" + id + "' was not found.");
    }
}
