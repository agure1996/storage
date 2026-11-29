package dev.wordnomad.api.common.error;

import org.springframework.http.HttpStatus;

/** The request clashes with data that already exists. Becomes HTTP 409. */
public class ConflictException extends ApiException {

    public ConflictException(String message) {
        super(HttpStatus.CONFLICT, message);
    }
}
