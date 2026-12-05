package com.khmerphotomath.backend.physics;

import com.khmerphotomath.backend.physics.dto.PhysicsAnalyzeRequest;
import com.khmerphotomath.backend.physics.dto.PhysicsAnalyzeResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;

@Service
public class PhysicsAiService {

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String geminiApiKey;
    private final String geminiModel;

    public PhysicsAiService(
            ObjectMapper objectMapper,
            @Value("${GEMINI_API_KEY:}") String geminiApiKey,
            @Value("${GEMINI_MODEL:gemini-3.5-flash-lite}") String geminiModel
    ) {
        this.restClient = RestClient.create();
        this.objectMapper = objectMapper;
        this.geminiApiKey = geminiApiKey == null ? "" : geminiApiKey.trim();
        this.geminiModel = (geminiModel == null || geminiModel.isBlank()) ? "gemini-3.5-flash-lite" : geminiModel.trim();
    }

    public PhysicsAnalyzeResponse analyzeImage(PhysicsAnalyzeRequest request) {
        if (geminiApiKey.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY=... to .env.local and restart the backend."
            );
        }

        ImagePayload payload = extractBase64Payload(request.imageBase64(), request.mimeType());
        String prompt = buildPrompt(request.language());

        Map<String, Object> body = Map.of(
                "contents", List.of(
                        Map.of(
                                "parts", List.of(
                                        Map.of("text", prompt),
                                        Map.of(
                                                "inline_data", Map.of(
                                                        "mime_type", payload.mimeType(),
                                                        "data", payload.base64Data()
                                                )
                                        )
                                )
                        )
                ),
                "generationConfig", Map.of(
                        "temperature", 0.2,
                        "maxOutputTokens", 8192,
                        "responseMimeType", "application/json"
                )
        );

        String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                + geminiModel + ":generateContent?key=" + geminiApiKey;

        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(Map.class);

            String jsonText = extractCandidateText(response);
            return objectMapper.readValue(jsonText, PhysicsAnalyzeResponse.class);
        } catch (RestClientResponseException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Gemini API error (" + ex.getStatusCode().value() + "): " + ex.getResponseBodyAsString(),
                    ex
            );
        } catch (ResponseStatusException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Failed to parse AI physics response: " + ex.getMessage(),
                    ex
            );
        }
    }

    @SuppressWarnings("unchecked")
    private String extractCandidateText(Map<String, Object> response) {
        if (response == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Empty response from Gemini API.");
        }
        List<Map<String, Object>> candidates = (List<Map<String, Object>>) response.get("candidates");
        if (candidates == null || candidates.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "No candidates returned from Gemini API.");
        }
        Map<String, Object> content = (Map<String, Object>) candidates.get(0).get("content");
        if (content == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Missing content in Gemini response.");
        }
        List<Map<String, Object>> parts = (List<Map<String, Object>>) content.get("parts");
        if (parts == null || parts.isEmpty() || parts.get(0).get("text") == null) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Missing text part in Gemini response.");
        }
        String raw = String.valueOf(parts.get(0).get("text")).trim();
        if (raw.startsWith("```")) {
            raw = raw.replaceFirst("^```(?:json)?\\s*", "").replaceFirst("\\s*```$", "").trim();
        }
        return raw;
    }

    private ImagePayload extractBase64Payload(String rawInput, String fallbackMimeType) {
        String trimmed = rawInput.trim();
        String mimeType = (fallbackMimeType != null && !fallbackMimeType.isBlank())
                ? fallbackMimeType.trim()
                : "image/png";
        String base64 = trimmed;

        if (trimmed.startsWith("data:") && trimmed.contains(",")) {
            int commaIdx = trimmed.indexOf(',');
            String header = trimmed.substring(5, commaIdx);
            int semiIdx = header.indexOf(';');
            if (semiIdx > 0) {
                mimeType = header.substring(0, semiIdx);
            } else if (!header.isBlank()) {
                mimeType = header;
            }
            base64 = trimmed.substring(commaIdx + 1).trim();
        }
        return new ImagePayload(mimeType, base64);
    }

    private String buildPrompt(String language) {
        return """
                You are an expert Cambodian High School & University Physics tutor specializing in Khmer physics textbooks, including:
                - ជំពូក១ មេកានិច • មេរៀនទី១ ចលនាក្នុងប្លង់និងក្នុងលំហ (2D & 3D Kinematics with unit vectors i, j, k):
                  • Displacement vector: Δr⃗ = r⃗₂ - r⃗₁ = (x₂ - x₁)i⃗ + (y₂ - y₁)j⃗ + (z₂ - z₁)k⃗ and magnitude |Δr⃗| = √(Δx² + Δy² + Δz²)
                  • Average velocity: v⃗_avg = Δr⃗ / Δt and average speed |v⃗_avg| = |Δr⃗| / Δt
                  • Instantaneous velocity: v⃗(t) = dr⃗/dt = (dx/dt)i⃗ + (dy/dt)j⃗ + (dz/dt)k⃗
                  • Instantaneous acceleration: a⃗(t) = dv⃗/dt = (d²x/dt²)i⃗ + (d²y/dt²)j⃗ + (d²z/dt²)k⃗
                  • Vector magnitude in 3D: |r⃗| = √(x² + y² + z²) and 2D angle θ = arctan(v_y / v_x)
                - Thermodynamics, Electricity & Magnetism, Waves & Optics, and Oscillations.

                Analyze the physics problem(s) in the attached image (it may be in Khmer, English, or handwritten).
                CRITICAL: If the image contains MULTIPLE numbered problems (for example: 1, 2, 3, 4, 5, 6, 7), you MUST solve ALL visible numbered problems in the image — NEVER stop at just the first problem!
                Create a dedicated step in "steps" for EVERY numbered problem (and/or each sub-question like "១. ...", "២.ក ...", "២.ខ ...", "៣. ...") so that every single problem in the photo is solved completely.
                In "finalValue", list the final answer for every solved problem separated by newlines ("\n"), e.g.:
                1) Δr⃗ = ...
                2) ...

                IMPORTANT — Format every solution strictly in Cambodian Physics textbook line-by-line style (ចុះបន្ទាត់តាមជួរនីមួយៗ មិនសរសេរតគ្នាជាកថាខណ្ឌទេ).
                Inside each step's "expression", use "\n" newlines so every keyword starts on its own line, like this exact template:
                យើងមាន : <general formula or vector relation>
                តែ : <condition, if any>
                នោះ : <derived formula>
                ដោយ : <given values / សម្មតិកម្ម with SI units>
                គេបាន : <substituted numbers>
                         = <intermediate calculation> = <result with unit>
                ដូចនេះ : <restated question> គឺ <final answer with SI unit>

                If the problem has sub-questions (ក, ខ, គ), create one step per sub-question (with titleKm like "ក. គណនា...") and follow that exact multi-line template inside "expression". Keep "explanationKm" concise (1 short sentence). Put the concise final answer in "finalValue" and "unit".

                Return ONLY valid JSON matching this exact schema:
                {
                  "chapter": "MECHANICS | THERMODYNAMICS | ELECTRICITY | WAVES_OPTICS",
                  "titleKm": "Short Khmer title of the physics topic/problem",
                  "titleEn": "Short English title of the physics topic/problem",
                  "problemText": "Extracted problem statement or given equations/vectors from the image",
                  "equation": "Primary physics formula(s) used",
                  "finalValue": "Final answer expression (include vector components i⃗, j⃗, k⃗ and/or magnitude)",
                  "unit": "SI unit (e.g. m, m/s, m/s², A, Pa, J, s, or empty string if included in finalValue)",
                  "confidence": 96,
                  "steps": [
                    {
                      "titleKm": "Khmer step title (e.g. គណនាវ៉ិចទ័របម្លាស់ទី Δr⃗)",
                      "titleEn": "English step title",
                      "expression": "Mathematical substitution, derivative, and calculation for this step",
                      "explanationKm": "Clear Khmer explanation for students",
                      "explanationEn": "Clear English explanation"
                    }
                  ]
                }
                """;
    }

    private record ImagePayload(String mimeType, String base64Data) {
    }
}
