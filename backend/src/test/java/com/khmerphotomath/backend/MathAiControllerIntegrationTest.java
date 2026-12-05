package com.khmerphotomath.backend;

import com.khmerphotomath.backend.math.Grade12MathFormatPrompt;
import com.khmerphotomath.backend.math.MathAiService;
import com.khmerphotomath.backend.math.dto.MathAnalyzeResponse;
import com.khmerphotomath.backend.physics.PhysicsAiService;
import com.khmerphotomath.backend.physics.dto.PhysicsAnalyzeRequest;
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
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "MATH_GEMINI_API_KEY=",
        "PHYSICS_GEMINI_API_KEY="
})
class MathAiControllerIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private MathAiService mathAiService;

    @Autowired
    private PhysicsAiService physicsAiService;

    @Autowired
    private ObjectMapper objectMapper;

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
                .andExpect(jsonPath("$.message", containsString("MATH_GEMINI_API_KEY")));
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

        // Limits, Derivatives, Integrals & KaTeX LaTeX formatting
        assertTrue(prompt.contains("L'Hôpital"));
        assertTrue(prompt.contains("(xˣ)'=xˣ(1+ln x)"));
        assertTrue(prompt.contains("Partial fractions"));
        assertTrue(prompt.contains("Tabular method"));
        assertTrue(prompt.contains("\\frac{numerator}{denominator}"));
        assertTrue(prompt.contains("\\lim_{x \\to 3}"));
    }

    @Test
    void mathAndPhysicsKeysAreStrictlyIsolated() {
        assertFalse(mathAiService.isConfigured());
        ResponseStatusException physEx = assertThrows(
                ResponseStatusException.class,
                () -> physicsAiService.analyzeImage(new PhysicsAnalyzeRequest("dGVzdA==", "image/png", "km"))
        );
        assertTrue(physEx.getReason() != null && physEx.getReason().contains("PHYSICS_GEMINI_API_KEY"));
    }

    @Test
    void repairsSingleBackslashLatexEscapesInsideJsonResponse() {
        String brokenJson = """
                {
                  "grade12": true,
                  "scopeMessageKm": "",
                  "scopeMessageEn": "",
                  "topic": "LIMIT",
                  "chapterSectionKm": "លីមីត",
                  "chapterSectionEn": "Limits",
                  "titleKm": "គណនាលីមីត",
                  "titleEn": "Evaluate limit",
                  "expression": "$A = \\lim_{x \\to 0} \\frac{\\sin x}{x} + \\pi \\pm 1$",
                  "formulaUsed": "$x \\neq 0$",
                  "result": "$1 + \\pi \\pm 1$",
                  "confidence": 97,
                  "steps": [
                    {
                      "titleKm": "ជំហាន ១",
                      "titleEn": "Step 1",
                      "detailKm": "ប្រើរូបមន្ត",
                      "detailEn": "Apply rule",
                      "mathExpression": "យើងមាន : $\\frac{\\sqrt{x}}{\\pi} \\neq 0$\\nដូចនេះ : $\\beta = \\pm 2$"
                    }
                  ]
                }
                """.replace("\\\\", "\\");

        String repaired = MathAiService.repairLatexJsonEscapes(brokenJson);
        MathAnalyzeResponse parsed = objectMapper.readValue(repaired, MathAnalyzeResponse.class);
        assertTrue(parsed.grade12());
        assertEquals(1, parsed.steps().size());
        assertTrue(parsed.expression().contains("\\pi"));
        assertTrue(parsed.expression().contains("\\pm"));
        assertTrue(parsed.expression().contains("\\frac"));
        assertTrue(parsed.expression().contains("\\to"));
        assertTrue(parsed.steps().get(0).mathExpression().contains("\n"));
        assertTrue(parsed.steps().get(0).mathExpression().contains("\\neq"));
        assertTrue(parsed.steps().get(0).mathExpression().contains("\\beta"));
    }
}
