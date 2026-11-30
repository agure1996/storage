package dev.wordnomad.api;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.wordnomad.api.support.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

/** The contract ships inside the jar and is served for Swagger UI. */
@AutoConfigureMockMvc
@IntegrationTest
class OpenApiContractIT {

    @Autowired
    MockMvc mvc;

    @Test
    void servesTheContract() throws Exception {
        mvc.perform(get("/openapi/wordnomad-api.yaml"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("openapi: 3.0.3")));
    }
}
