package dev.wordnomad.api;

import dev.wordnomad.api.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import javax.sql.DataSource;
import java.sql.Connection;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * A tripwire: integration tests must run against the throwaway Testcontainers database,
 * never against your local database (port 5432), where they would mix test rows into your progress.
 */
@IntegrationTest
class DatabaseTestSafetyIT {

    @Autowired
    DataSource dataSource;

    @Test
    void testsUseTheThrowawayDatabase() throws Exception {
        try (Connection connection = dataSource.getConnection()) {
            String url = connection.getMetaData().getURL();
            assertThat(url).startsWith("jdbc:postgresql:").doesNotContain(":5432/");
            assertThat(connection.getMetaData().getDatabaseProductName()).isEqualTo("PostgreSQL");
        }
    }
}
