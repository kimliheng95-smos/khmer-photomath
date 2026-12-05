package com.khmerphotomath.backend;

import com.khmerphotomath.backend.math.Grade12MathFormatPrompt;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = "GEMINI_API_KEY=")
class MathAiControllerIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).build();
    }

    @Test
    void statusEndpointReportsGrade12Metadata() throws Exception {
        mockMvc.perform(get("/api/math/ai/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.grade", is(12)))
                .andExpect(jsonPath("$.chapters", is(7)));
    }

    @Test
    void analyzeRejectsEmptyPayloadWithBadRequest() throws Exception {
        mockMvc.perform(post("/api/math/ai/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("imageBase64 or expression")));
    }

    @Test
    void analyzeReturnsServiceUnavailableWhenApiKeyNotConfigured() throws Exception {
        mockMvc.perform(post("/api/math/ai/analyze")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "expression": "y'' - 5y' + 6y = 0",
                                  "language": "km"
                                }
                                """))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.message", containsString("GEMINI_API_KEY")));
    }

    @Test
    void grade12PromptCoversAllPdfTextbookChaptersAndFormats() {
        String prompt = Grade12MathFormatPrompt.buildSystemPrompt("km", false, "f(x) = x^3 - 3x + 2");

        // Cambodian textbook style & strict Grade 12 gate
        assertTrue(prompt.contains("យើងមាន :"));
        assertTrue(prompt.contains("គេបាន :"));
        assertTrue(prompt.contains("ដូចនេះ :"));
        assertTrue(prompt.contains("\"grade12\": false"));

        // Differential Equations §1–§8 & undetermined coefficients
        assertTrue(prompt.contains("(E): aλ² + bλ + c = 0"));
        assertTrue(prompt.contains("A·x²·e^(αx)"));
        assertTrue(prompt.contains("Variation of parameters"));

        // Function Study §31–§35
        assertTrue(prompt.contains("ប្លង់សិក្សាអនុគមន៍"));
        assertTrue(prompt.contains("f(2a − x) + f(x) = 2b"));
        assertTrue(prompt.contains("f''(x) = 0"));

        // Conics & 3D Geometry §13–§36
        assertTrue(prompt.contains("(y−k)²=4p(x−h)"));
        assertTrue(prompt.contains("c² = a² − b²"));
        assertTrue(prompt.contains("c² = a² + b²"));
        assertTrue(prompt.contains("V_ABCD = (1/6)|(AB⃗ × AC⃗)·AD⃗|"));
        assertTrue(prompt.contains("d(M,(P))"));

        // Probability §1–§12
        assertTrue(prompt.contains("Bayes' Theorem"));
        assertTrue(prompt.contains("Bin(n,p)"));
        assertTrue(prompt.contains("68%/95%/99.73%"));

        // Limits, Derivatives, Integrals
        assertTrue(prompt.contains("L'Hôpital"));
        assertTrue(prompt.contains("(xˣ)'=xˣ(1+ln x)"));
        assertTrue(prompt.contains("Partial fractions"));
        assertTrue(prompt.contains("Tabular method"));
    }
}
