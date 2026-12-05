package com.khmerphotomath.backend.math;

import com.khmerphotomath.backend.math.dto.MathAnalyzeRequest;
import com.khmerphotomath.backend.math.dto.MathAnalyzeResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/math/ai")
public class MathAiController {

    private final MathAiService mathAiService;

    public MathAiController(MathAiService mathAiService) {
        this.mathAiService = mathAiService;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        return Map.of(
                "configured", mathAiService.isConfigured(),
                "model", mathAiService.getConfiguredModel(),
                "grade", 12,
                "chapters", MathTopic.values().length
        );
    }

    @PostMapping("/analyze")
    public MathAnalyzeResponse analyze(@RequestBody MathAnalyzeRequest request) {
        return mathAiService.analyze(request);
    }
}

