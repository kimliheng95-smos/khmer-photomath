package com.khmerphotomath.backend.math;

import com.khmerphotomath.backend.math.dto.MathAnalyzeRequest;
import com.khmerphotomath.backend.math.dto.MathAnalyzeResponse;
import com.khmerphotomath.backend.math.dto.MathStepDto;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class MathAiService {

    private static final String DEFAULT_MODEL = "gemini-3.5-flash-lite";

    private final RestClient restClient;
    private final ObjectMapper objectMapper;
    private final String geminiApiKey;
    private final String geminiModel;

    @Autowired
    public MathAiService(
            ObjectMapper objectMapper,
            @Value("${GEMINI_API_KEY:}") String geminiApiKey,
            @Value("${GEMINI_MODEL:" + DEFAULT_MODEL + "}") String geminiModel
    ) {
        this(RestClient.create(), objectMapper, geminiApiKey, geminiModel);
    }

    MathAiService(
            RestClient restClient,
            ObjectMapper objectMapper,
            String geminiApiKey,
            String geminiModel
    ) {
        this.restClient = restClient;
        this.objectMapper = objectMapper;
        this.geminiApiKey = geminiApiKey == null ? "" : geminiApiKey.trim();
        this.geminiModel = (geminiModel == null || geminiModel.isBlank()) ? DEFAULT_MODEL : geminiModel.trim();
    }

    public boolean isConfigured() {
        return !geminiApiKey.isBlank();
    }

    public String getConfiguredModel() {
        return geminiModel;
    }

    public MathAnalyzeResponse analyze(MathAnalyzeRequest request) {
        if (request == null || (!request.hasImage() && !request.hasExpression())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Either imageBase64 or expression is required."
            );
        }

        if (geminiApiKey.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY=... to .env.local and restart the backend."
            );
        }

        String prompt = Grade12MathFormatPrompt.buildSystemPrompt(
                request.language(),
                request.hasImage(),
                request.expression()
        );

        List<Map<String, Object>> parts = new ArrayList<>();
        parts.add(Map.of("text", prompt));

        if (request.hasImage()) {
            ImagePayload payload = extractBase64Payload(request.imageBase64(), request.mimeType());
            parts.add(Map.of(
                    "inline_data", Map.of(
                            "mime_type", payload.mimeType(),
                            "data", payload.base64Data()
                    )
            ));
        }

        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("parts", parts)),
                "generationConfig", Map.of(
                        "temperature", 0.15,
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
            MathAnalyzeResponse parsed = objectMapper.readValue(jsonText, MathAnalyzeResponse.class);
            return normalizeResponse(parsed, request.expression());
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
                    "Failed to parse Grade 12 AI math response: " + ex.getMessage(),
                    ex
            );
        }
    }

    MathAnalyzeResponse normalizeResponse(MathAnalyzeResponse raw, String fallbackExpr) {
        MathTopic topic = raw.topic() != null ? raw.topic() : MathTopic.LIMIT;
        String expression = (raw.expression() != null && !raw.expression().isBlank())
                ? raw.expression().trim()
                : (fallbackExpr != null ? fallbackExpr.trim() : "");
        int confidence = Math.max(0, Math.min(100, raw.confidence() <= 0 ? 95 : raw.confidence()));

        List<MathStepDto> sanitizedSteps = new ArrayList<>();
        if (raw.steps() != null) {
            for (MathStepDto step : raw.steps()) {
                if (step == null) continue;
                String titleKm = nonBlank(step.titleKm(), step.titleEn(), "ជំហានដោះស្រាយ");
                String titleEn = nonBlank(step.titleEn(), step.titleKm(), "Solution step");
                sanitizedSteps.add(new MathStepDto(
                        titleKm,
                        titleEn,
                        step.detailKm() == null ? "" : step.detailKm().trim(),
                        step.detailEn() == null ? "" : step.detailEn().trim(),
                        step.mathExpression() == null ? "" : step.mathExpression().trim()
                ));
            }
        }

        return new MathAnalyzeResponse(
                raw.grade12(),
                raw.scopeMessageKm() == null ? "" : raw.scopeMessageKm().trim(),
                raw.scopeMessageEn() == null ? "" : raw.scopeMessageEn().trim(),
                topic,
                raw.chapterSectionKm() == null ? "" : raw.chapterSectionKm().trim(),
                raw.chapterSectionEn() == null ? "" : raw.chapterSectionEn().trim(),
                nonBlank(raw.titleKm(), raw.titleEn(), "លំហាត់គណិតវិទ្យាថ្នាក់ទី១២"),
                nonBlank(raw.titleEn(), raw.titleKm(), "Grade 12 Math Problem"),
                expression,
                raw.formulaUsed() == null ? "" : raw.formulaUsed().trim(),
                raw.result() == null ? "" : raw.result().trim(),
                confidence,
                sanitizedSteps
        );
    }

    private String nonBlank(String primary, String secondary, String fallback) {
        if (primary != null && !primary.isBlank()) return primary.trim();
        if (secondary != null && !secondary.isBlank()) return secondary.trim();
        return fallback;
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

    private record ImagePayload(String mimeType, String base64Data) {
    }
}

