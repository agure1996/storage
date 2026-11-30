package dev.wordnomad.api.content;

import dev.wordnomad.api.language.LanguagePair;

import java.util.List;

/**
 * Where course content comes from. The service depends on this interface, not on files, so content could later
 * come from a database or another service without changing anything else.
 */
public interface CourseContentSource {

    /**
     * Reads one content file for a pair as a list of records.
     *
     * @throws ContentNotFoundException if the pair has no such file
     * @throws IllegalStateException    if the file exists but is broken (a content bug, so a 500)
     */
    <T> List<T> readList(LanguagePair pair, ContentFile file, Class<T> type);

    /** Reads a content file that holds one object rather than a list. Same errors as {@link #readList}. */
    <T> T readOne(LanguagePair pair, ContentFile file, Class<T> type);

    /**
     * Reads a further dialect's forms for a pair, e.g. Egyptian for Arabic.
     *
     * @param locale the dialect's locale, e.g. "ar-EG"
     * @throws ContentNotFoundException if the pair has no forms for that dialect
     */
    DialectForms readDialectForms(LanguagePair pair, String locale);
}
