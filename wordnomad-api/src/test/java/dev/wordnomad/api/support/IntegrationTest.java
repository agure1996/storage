package dev.wordnomad.api.support;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

/**
 * Put this on every {@code …IT} class. It starts the whole app with:
 * <ul>
 *   <li>a real PostgreSQL in Docker ({@link TestDatabase}),</li>
 *   <li>the "test" profile (no Claude key, nothing reaches real services),</li>
 *   <li>{@code MockMvc}, to send HTTP requests without a real server.</li>
 * </ul>
 * One annotation instead of four means every integration test is set up the same way.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(TestDatabase.class)
public @interface IntegrationTest {
}
