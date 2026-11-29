package dev.wordnomad.api.content;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.ObjectReader;
import com.fasterxml.jackson.databind.DeserializationFeature;
import dev.wordnomad.api.language.LanguagePair;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Component;

/**
 * Reads content from JSON files on the classpath: {@code content/{target}/{source}/{file}}, for example
 * {@code content/nl-NL/en-GB/word-bank.json} for Dutch learned from English.
 * <p>
 * Target first, because a future content jar would hold one target language for every source language.
 * Unknown fields are rejected, so a typo in a content file is found by the tests rather than silently ignored.
 */
@Component
public class ClasspathCourseContentSource implements CourseContentSource {

    static final String ROOT = "classpath:content/";

    private final ResourceLoader resources;
    private final ObjectMapper mapper;

    public ClasspathCourseContentSource(ResourceLoader resources, ObjectMapper mapper) {
        this.resources = resources;
        this.mapper = mapper;
    }

    @Override
    public <T> List<T> readList(LanguagePair pair, ContentFile file, Class<T> type) {
        List<T> items = read(pair, file, mapper.readerForListOf(type));
        return List.copyOf(items);
    }

    @Override
    public <T> T readOne(LanguagePair pair, ContentFile file, Class<T> type) {
        return read(pair, file, mapper.readerFor(type));
    }

    @Override
    public DialectForms readDialectForms(LanguagePair pair, String locale) {
        return read(pair, ContentFile.DIALECT_FORMS, location(pair, ContentFile.DIALECT_FORMS) + "/" + locale + ".json",
                mapper.readerFor(DialectForms.class));
    }

    private <T> T read(LanguagePair pair, ContentFile file, ObjectReader reader) {
        return read(pair, file, location(pair, file), reader);
    }

    private <T> T read(LanguagePair pair, ContentFile file, String location, ObjectReader reader) {
        Resource resource = resources.getResource(location);
        if (!resource.exists()) {
            throw new ContentNotFoundException(pair, file);
        }
        try (InputStream in = resource.getInputStream()) {
            return reader.with(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).readValue(in);
        } catch (IOException | IllegalArgumentException e) {
            throw new IllegalStateException("Content file " + location + " is broken: " + e.getMessage(), e);
        }
    }

    static String location(LanguagePair pair, ContentFile file) {
        return ROOT + pair.target().value() + "/" + pair.source().value() + "/" + file.fileName();
    }
}
