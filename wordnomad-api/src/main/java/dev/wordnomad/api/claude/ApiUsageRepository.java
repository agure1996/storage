package dev.wordnomad.api.claude;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;

/** Claude calls and their cost, queried by time for the monthly budget. */
public interface ApiUsageRepository extends JpaRepository<ApiUsage, Long> {

    @Query("select sum(u.costUsd) from ApiUsage u where u.usedAt >= :since")
    BigDecimal sumCostSince(@Param("since") Instant since);

    /** Total spent since {@code since}; zero when there were no calls. */
    default BigDecimal totalCostSince(Instant since) {
        BigDecimal total = sumCostSince(since);
        return total == null ? BigDecimal.ZERO : total;
    }

    long countByUsedAtGreaterThanEqual(Instant since);
}
