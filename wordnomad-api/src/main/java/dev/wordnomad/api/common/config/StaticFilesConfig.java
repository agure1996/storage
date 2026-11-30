package dev.wordnomad.api.common.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;

/**
 * The two kinds of files this server hands out besides the API:
 * <ul>
 *   <li>{@code /audio/**}: the recorded voices, read from disk ({@link AudioProperties}), so new recordings play
 *       without a rebuild.</li>
 *   <li>{@code /openapi/**}: the API contract (Swagger UI reads it from there).</li>
 * </ul>
 */
@Configuration
@EnableConfigurationProperties(AudioProperties.class)
public class StaticFilesConfig implements WebMvcConfigurer {

    private final String audioLocation;

    public StaticFilesConfig(AudioProperties properties) {
        String uri = Path.of(properties.dir()).toAbsolutePath().normalize().toUri().toString();
        this.audioLocation = uri.endsWith("/") ? uri : uri + "/";
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Copied from contract/ into the jar by the build (see pom.xml, "copy-contract").
        registry.addResourceHandler("/openapi/**")
                .addResourceLocations("classpath:/openapi/");
        registry.addResourceHandler("/audio/**")
                .addResourceLocations(audioLocation)
                .setCachePeriod(0); // index.js changes whenever new recordings are fetched
    }

    String audioLocation() {
        return audioLocation;
    }
}
