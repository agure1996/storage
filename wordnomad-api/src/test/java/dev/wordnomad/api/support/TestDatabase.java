package dev.wordnomad.api.support;

import java.sql.Connection;
import java.sql.SQLException;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

/**
 * A real PostgreSQL for integration tests, started in Docker by Testcontainers.
 * <ul>
 *   <li><b>One container per test run.</b> It's a static field, so every test class and every Spring
 *       test context shares it, instead of each starting its own.</li>
 *   <li><b>Optionally kept between runs.</b> With {@code testcontainers.reuse.enable=true} in
 *       {@code ~/.testcontainers.properties}, the container stays up after the tests and the next run
 *       reconnects in about a second. Without that file (e.g. in CI) a fresh container is used each run.</li>
 *   <li><b>Always a clean schema.</b> Because a reused container keeps old rows, Flyway wipes and rebuilds
 *       the schema at the start of every run ({@link #cleanThenMigrate()}). That takes milliseconds.</li>
 * </ul>
 * {@code @ServiceConnection} hands the container's URL, user and password to Spring, so there is nothing to configure.
 * Needs Docker running (Docker Desktop on Windows). Used through {@link IntegrationTest}.
 */
@TestConfiguration(proxyBeanMethods = false)
public class TestDatabase {

    /** Same version as compose.yaml: tests should see exactly what you run. */
    public static final String IMAGE = "postgres:17-alpine";

    private static final PostgreSQLContainer<?> POSTGRES =
            new PostgreSQLContainer<>(DockerImageName.parse(IMAGE)).withReuse(true);

    @Bean
    @ServiceConnection
    PostgreSQLContainer<?> postgres() {
        return POSTGRES;
    }

    /** Replaces Spring Boot's "just migrate": wipe the test database first, then build it from the migrations. */
    @Bean
    FlywayMigrationStrategy cleanThenMigrate() {
        return flyway -> {
            refuseIfNotATestDatabase(flyway);
            flyway.clean();
            flyway.migrate();
        };
    }

    /** clean() drops everything. Make sure it can never run against your real local database (port 5432). */
    private static void refuseIfNotATestDatabase(Flyway flyway) {
        DataSource dataSource = flyway.getConfiguration().getDataSource();
        try (Connection connection = dataSource.getConnection()) {
            String url = connection.getMetaData().getURL();
            if (url.contains(":5432/")) {
                throw new IllegalStateException("Refusing to wipe " + url + ": that looks like the real local database, "
                        + "not the Testcontainers one. Check the test configuration.");
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Could not check which database the tests are using", e);
        }
    }
}
