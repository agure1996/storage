package dev.wordnomad.api.common.error;

import org.springframework.http.HttpStatus;

/** Thrown when the caller sent something we cannot use. Becomes HTTP 400. */
public class BadRequestException extends ApiException {

    public BadRequestException(String message) {
        super(HttpStatus.BAD_REQUEST, message);
    }
}
