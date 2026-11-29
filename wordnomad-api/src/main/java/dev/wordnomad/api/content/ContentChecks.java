package dev.wordnomad.api.content;

/** Small checks shared by the content records, so a broken content file fails loudly when it is read. */
final class ContentChecks {

    private ContentChecks() {
    }

    static void notBlank(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(field + " must not be empty");
        }
    }

    /** An optional text: missing (null) is fine, but present and empty is a mistake in the file. */
    static void nullOrText(String value, String field) {
        if (value != null && value.isBlank()) {
            throw new IllegalArgumentException(field + " must be left out or have text, not be empty");
        }
    }
}
