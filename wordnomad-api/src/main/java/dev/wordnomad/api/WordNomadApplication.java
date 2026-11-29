package dev.wordnomad.api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * Entry point. Each feature lives in its own package (language, word, practice, progress, content,
 * conversation, claude, speech) with the same layout: entity, repository, service, and an {@code api} sub-package.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class WordNomadApplication {

    public static void main(String[] args) {
        SpringApplication.run(WordNomadApplication.class, args);
    }
}
