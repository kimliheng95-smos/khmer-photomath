package com.khmerphotomath.backend.physics;

import com.khmerphotomath.backend.physics.dto.PhysicsAnalyzeRequest;
import com.khmerphotomath.backend.physics.dto.PhysicsAnalyzeResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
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
            @Value("${PHYSICS_GEMINI_API_KEY:}") String physicsGeminiApiKey,
            @Value("${PHYSICS_GEMINI_MODEL:gemini-3.5-flash}") String physicsGeminiModel
    ) {
        this.restClient = RestClient.builder()
                .requestFactory(new JdkClientHttpRequestFactory())
                .build();
        this.objectMapper = objectMapper;
        this.geminiApiKey = physicsGeminiApiKey == null ? "" : physicsGeminiApiKey.trim();
        this.geminiModel = (physicsGeminiModel == null || physicsGeminiModel.isBlank())
                ? "gemini-3.5-flash"
                : physicsGeminiModel.trim();
    }

    public PhysicsAnalyzeResponse analyzeImage(PhysicsAnalyzeRequest request) {
        if (geminiApiKey.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "PHYSICS_GEMINI_API_KEY is not configured. Add PHYSICS_GEMINI_API_KEY=... to .env.local and restart the backend."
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
                        "temperature", 0.1,
                        "maxOutputTokens", 32768,
                        "responseMimeType", "application/json"
                )
        );

        String url = "https://generativelanguage.googleapis.com/v1beta/models/"
                + geminiModel + ":generateContent?key=" + geminiApiKey;

        int maxAttempts = 3;
        for (int attempt = 1; attempt <= maxAttempts; attempt++) {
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
                int code = ex.getStatusCode().value();
                if ((code == 503 || code == 429) && attempt < maxAttempts) {
                    try {
                        Thread.sleep(1500L * attempt);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                    }
                    continue;
                }
                if (code == 503) {
                    throw new ResponseStatusException(
                            HttpStatus.SERVICE_UNAVAILABLE,
                            "សេវាកម្ម Gemini AI កំពុងមានអ្នកប្រើប្រាស់ច្រើនបណ្តោះអាសន្ន (503)។ សូមចុចសាកល្បងម្តងទៀតក្នុងពេលបន្តិចទៀត។",
                            ex
                    );
                }
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Gemini API error (" + code + "): " + ex.getResponseBodyAsString(),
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
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Gemini AI temporarily unavailable.");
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

                ====================================================================
                0. STRICT PHYSICS-ONLY SUBJECT GATE (CHECK FIRST!)
                ====================================================================
                FIRST, verify that the attached image is actually a PHYSICS (រូបវិទ្យា) problem or physics theory question (Mechanics, Kinematics, Dynamics, Thermodynamics, Electricity & Magnetism, Waves & Optics, Oscillations, Nuclear/Modern Physics).
                CRITICAL SUBJECT REJECTION RULE:
                - If the image is ANY OTHER SUBJECT — including Pure Mathematics (គណិតវិទ្យា: limits, derivatives, integrals, complex numbers, probability, conics, differential equations without physical quantities/units), Chemistry (គីមីវិទ្យា: chemical equations, moles, pH, organic chemistry), Biology (ជីវវិទ្យា), History, Geography, Khmer Literature, English, or a non-academic photo:
                  1) DO NOT SOLVE IT!
                  2) Set "physics": false.
                  3) Set "scopeMessageKm": "នេះមិនមែនជាលំហាត់រូបវិទ្យាទេ (រកឃើញ៖ <ឈ្មោះមុខវិជ្ជា>)។ សូមផ្ទុករូបភាពលំហាត់រូបវិទ្យាប៉ុណ្ណោះ!"
                  4) Set "scopeMessageEn": "This isn't a Physics problem (detected: <subject>). Please upload a Physics problem only!"
                  5) Set "chapter": "MECHANICS", "titleKm": "", "titleEn": "", "problemText": "", "equation": "", "finalValue": "", "unit": "", "confidence": 0, "steps": [] and STOP immediately.

                If it IS a Physics problem/question, set "physics": true, "scopeMessageKm": "", "scopeMessageEn": "", and solve it completely:
                - ជំពូក១ មេកានិច • មេរៀនទី១ ចលនាក្នុងប្លង់និងក្នុងលំហ (2D & 3D Kinematics with unit vectors i, j, k):
                  • Displacement vector: Δr⃗ = r⃗₂ - r⃗₁ = (x₂ - x₁)i⃗ + (y₂ - y₁)j⃗ + (z₂ - z₁)k⃗ and magnitude |Δr⃗| = √(Δx² + Δy² + Δz²)
                  • Average velocity: v⃗_avg = Δr⃗ / Δt and average speed |v⃗_avg| = |Δr⃗| / Δt
                  • Instantaneous velocity: v⃗(t) = dr⃗/dt = (dx/dt)i⃗ + (dy/dt)j⃗ + (dz/dt)k⃗
                  • Instantaneous acceleration: a⃗(t) = dv⃗/dt = (d²x/dt²)i⃗ + (d²y/dt²)j⃗ + (d²z/dt²)k⃗
                  • Vector magnitude in 3D: |r⃗| = √(x² + y² + z²) and 2D angle θ = arctan(v_y / v_x)
                - Standard Grade 12 Khmer Physics Symbols & Units (Preserve these exact symbols & subscripts when scanning):
                  • Mechanics & Waves: A (m²), a (m or m/s²), g (m/s²), K / K_av (J), k (rd/m), m / m_o (kg), M (kg/mol), N_A (mol⁻¹), v / v_rms (m/s), W / W_M / W_U (J), x_L / x_D (m), y (m), Z (m), λ (m), ω (rd/s), f (Hz), T (s), ρ (kg/m³)
                  • Thermodynamics: P (Pa), V (m³), T / T_C / T_h (K), n (mol), R (8.314 J/mol·K), K_B (J/K), U (J), Q / Q_C / Q_h / Q_J (J), e / e_c / e_M (%)
                  • Electricity & Magnetism: B (T), C (F), E / E_m / e (V), E_L / E_Lm / E_C / E_Cm / E_LC (J), F / F_e / F_m (N), I / I_p / I_m / i (A), L (H), l / l' / d / D (m), P / P_e1 / P_e2 / P_J (W), q / q_m (C), R (Ω), Z (Ω), τ (s), ρ (Ωm), μ_0 (Tm/A), μ_r, φ / φ_i / φ_v (rd), Φ (Wb), Rd (%).

                Analyze the physics problem(s) or question(s) in the attached image (it may be in Khmer, English, or handwritten).
                CRITICAL VERIFICATION RULES (Read & verify carefully BEFORE solving to avoid mistakes):
                1. CAREFUL OCR & CHARACTER CHECK: Read every Khmer word (including subscripts/ជើងអក្សរ and vowels), English letter, number, plus/minus sign (+ / -), exponent (², ³, 10⁻³¹), subscript (₁, ₂, i, f, m, L, C), and unit accurately. Never confuse visually similar characters (e.g. I vs l vs 1, O vs 0, μ vs u, ω vs w, Φ vs φ, ខ vs ម, ន vs រ, ត vs ដ).
                2. KHMER SPELLING & GRAMMAR PROOFREAD: Proofread all Khmer text you output in titleKm, problemText, explanationKm, and expression to ensure accurate Cambodian spelling and physics terminology (e.g. វ៉ិចទ័រ, បម្លាស់ទី, ល្បឿន, សំទុះ, កម្លាំង, ថាមពល, តង់ស្យុង, រេស៊ីស្តង់, អានុភាព, ប្រេកង់, ជំហានរលក, ដូចនេះ, យើងមាន, គេបាន, ដោយ, នោះ) with zero typos or broken characters.
                3. CHECK THE EXACT QUESTION: Identify exactly what each problem and sub-question (ក, ខ, គ) is asking for (e.g., displacement vs. position, velocity vector vs. speed magnitude, theory explanation vs. calculation) before choosing the formula.
                4. UNIT CONVERSION: Explicitly convert non-SI units (e.g. 5.0 cm = 0.05 m) in the "ដោយ :" line before calculating.
                5. DOUBLE-CHECK MATH: Verify every derivative, integral, sign, square, square root, and arithmetic result before writing "finalValue".
                6. SOLVE ALL ITEMS: If the image contains MULTIPLE numbered problems or questions (1, 2, 3, ..., 6, 7), you MUST solve and answer EVERY SINGLE ONE — NEVER skip any!
                - If an item is a **conceptual / theory / definition / "why" question** (សំណួរទ្រឹស្តី, ពន្យល់, ដូចម្តេច, ហេតុអ្វី), answer the question clearly and accurately in Khmer (stating the physics law/principle, explanation, and concluding with "ដូចនេះ : <direct answer>"). Do NOT invent fake numbers if no calculation is asked.
                - If an item is a **calculation problem**, format it strictly in Cambodian Physics textbook line-by-line style (ចុះបន្ទាត់តាមជួរនីមួយៗ មិនសរសេរតគ្នាជាកថាខណ្ឌទេ):
                  យើងមាន : <general formula or vector relation>
                  តែ : <condition, if any>
                  នោះ : <derived formula>
                  ដោយ : <given values / សម្មតិកម្ម with SI units>
                  គេបាន : <substituted numbers>
                           = <intermediate calculation> = <result with unit>
                  ដូចនេះ : <restated question> គឺ <final answer with SI unit>

                Create a dedicated step in "steps" for EVERY numbered problem/question (and/or sub-question like "១. ...", "២.ក ...", "២.ខ ...").
                In "finalValue", write the COMPLETE, full final answer for every solved problem/question separated by newlines ("\n") — NEVER abbreviate or use "..." to shorten any answer.
                NEVER omit intermediate steps or use "..." anywhere in "steps" or "finalValue". Keep "explanationKm" concise (1 short sentence). Put the complete final answer in "finalValue" and "unit".

                Return ONLY valid JSON matching this exact schema (notice how "expression" MUST use "\\n" newlines for every line):
                {
                  "physics": true,
                  "scopeMessageKm": "",
                  "scopeMessageEn": "",
                  "chapter": "MECHANICS | THERMODYNAMICS | ELECTRICITY | WAVES_OPTICS",
                  "titleKm": "Short Khmer title of the physics topic/problem",
                  "titleEn": "Short English title of the physics topic/problem",
                  "problemText": "Full extracted problem statement or given equations/vectors from the image",
                  "equation": "Primary physics formula(s) used",
                  "finalValue": "1) F = 25.0 N\\n2) a = 6.25 m/s²",
                  "unit": "SI unit (or empty string if units are already inside finalValue)",
                  "confidence": 96,
                  "steps": [
                    {
                      "titleKm": "១. ក. គណនាកម្លាំងផ្គួបដែលមានអំពើលើវត្ថុ",
                      "titleEn": "1a. Calculate the resultant force",
                      "expression": "យើងមាន : F⃗ = F⃗₁ + F⃗₂\\nតែ : F⃗₁ ⊥ F⃗₂\\nនោះ : F = √(F₁² + F₂²)\\nដោយ : F₁ = 20.0 N, F₂ = 15.0 N\\nគេបាន : F = √((20.0)² + (15.0)²)\\n         = √(400 + 225) = 25.0 N\\nដូចនេះ : កម្លាំងផ្គួបដែលមានអំពើលើវត្ថុ គឺ F = 25.0 N",
                      "explanationKm": "អនុវត្តតាមក្បួនបូកវ៉ិចទ័រកម្លាំងកែងគ្នា។",
                      "explanationEn": "Apply perpendicular vector addition."
                    }
                  ]
                }
                """;
    }

    private record ImagePayload(String mimeType, String base64Data) {
    }
}
