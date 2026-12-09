package com.spacium;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spacium.optimization.max-evaluations=1")
@ActiveProfiles("test")
@AutoConfigureMockMvc
class OptimizationBudgetApiTest extends TenantTestSupport {
    @Autowired ObjectMapper json;

    @Test
    void reportsReferenceTruncationAndDiscardsAnInterruptedAlternative() throws Exception {
        mvc.perform(post("/api/optimizations/previews").contentType(APPLICATION_JSON)
            .content(json.writeValueAsBytes(OptimizationApiTest.threeLayouts())))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.requestedProposals").value(3))
            .andExpect(jsonPath("$.returnedProposals").value(1))
            .andExpect(jsonPath("$.proposals[0].result.searchLimited").value(true))
            .andExpect(jsonPath("$.proposals[0].result.evaluatedCandidates").value(1))
            .andExpect(jsonPath("$.proposals[0].result.unplaced[0].reason").value("SEARCH_BUDGET"))
            .andExpect(jsonPath("$.search.maxReferenceEvaluations").value(1))
            .andExpect(jsonPath("$.search.maxAlternativeEvaluations").value(1))
            .andExpect(jsonPath("$.search.alternativeAttempts").value(1))
            .andExpect(jsonPath("$.search.alternativeEvaluations").value(1))
            .andExpect(jsonPath("$.search.alternativeBudgetExhausted").value(true));
    }
}
