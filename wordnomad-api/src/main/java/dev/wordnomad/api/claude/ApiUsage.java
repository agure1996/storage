package dev.wordnomad.api.claude;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;

/** One Claude call and what it cost. */
@Entity
@Table(name = "api_usage")
public class ApiUsage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "used_at", nullable = false)
    private Instant usedAt;

    @Column(nullable = false)
    private String model;

    @Column(nullable = false)
    private String purpose;

    @Column(name = "input_tokens", nullable = false)
    private int inputTokens;

    @Column(name = "output_tokens", nullable = false)
    private int outputTokens;

    @Column(name = "cost_usd", nullable = false)
    private BigDecimal costUsd;

    protected ApiUsage() {
        // for JPA
    }

    public ApiUsage(Instant usedAt, String model, String purpose, int inputTokens, int outputTokens, BigDecimal costUsd) {
        this.usedAt = usedAt;
        this.model = model;
        this.purpose = purpose;
        this.inputTokens = inputTokens;
        this.outputTokens = outputTokens;
        this.costUsd = costUsd;
    }

    public Long getId() { return id; }
    public Instant getUsedAt() { return usedAt; }
    public String getModel() { return model; }
    public String getPurpose() { return purpose; }
    public int getInputTokens() { return inputTokens; }
    public int getOutputTokens() { return outputTokens; }
    public BigDecimal getCostUsd() { return costUsd; }
}
