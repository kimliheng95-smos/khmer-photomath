package com.khmerphotomath.backend;

import com.khmerphotomath.backend.math.MathProblemRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@ActiveProfiles("test")
class MathProblemControllerIntegrationTest {

    @Autowired
    private WebApplicationContext webApplicationContext;

    @Autowired
    private MathProblemRepository mathProblemRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).build();
        mathProblemRepository.deleteAll();
    }

    @Test
    void mathProblemLifecycleWorksEndToEnd() throws Exception {
        String payload = """
                {
                  "expression": "lim(x->2)(x^2 - 4)/(x - 2)",
                  "inputSource": "CAMERA",
                  "topic": "LIMIT",
                  "result": "4",
                  "bookmarked": false,
                  "confidence": 98,
                  "steps": [
                    {
                      "titleKm": "បំបែកផលគុណកត្តា និងសម្រួល",
                      "titleEn": "Factor numerator and cancel common term",
                      "detailKm": "បំបែក x² - 4 = (x - 2)(x + 2)",
                      "detailEn": "Factor x² - 4 = (x - 2)(x + 2)",
                      "mathExpression": "lim(x->2)(x + 2) = 4"
                    }
                  ]
                }
                """;

        MvcResult createResult = mockMvc.perform(post("/api/math/problems")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", containsString("/api/math/problems/")))
                .andExpect(jsonPath("$.expression", is("lim(x->2)(x^2 - 4)/(x - 2)")))
                .andExpect(jsonPath("$.topic", is("LIMIT")))
                .andExpect(jsonPath("$.result", is("4")))
                .andExpect(jsonPath("$.steps", hasSize(1)))
                .andExpect(jsonPath("$.bookmarked", is(false)))
                .andReturn();

        String location = createResult.getResponse().getHeader("Location");
        String id = location.substring(location.lastIndexOf('/') + 1);

        mockMvc.perform(get("/api/math/problems").param("topic", "LIMIT").param("q", "lim"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(patch("/api/math/problems/{id}/bookmark", id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "bookmarked": true }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarked", is(true)));

        mockMvc.perform(get("/api/math/problems").param("bookmarked", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        mockMvc.perform(delete("/api/math/problems/{id}", id))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/math/problems/{id}", id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status", is(404)));
    }
}
