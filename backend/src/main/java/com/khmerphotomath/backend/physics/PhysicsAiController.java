package com.khmerphotomath.backend.physics;

import com.khmerphotomath.backend.physics.dto.PhysicsAnalyzeRequest;
import com.khmerphotomath.backend.physics.dto.PhysicsAnalyzeResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/physics")
public class PhysicsAiController {

    private final PhysicsAiService physicsAiService;

    public PhysicsAiController(PhysicsAiService physicsAiService) {
        this.physicsAiService = physicsAiService;
    }

    @PostMapping("/analyze")
    public PhysicsAnalyzeResponse analyze(@Valid @RequestBody PhysicsAnalyzeRequest request) {
        return physicsAiService.analyzeImage(request);
    }
}
