package com.khmerphotomath.backend.physics.dto;

import jakarta.validation.constraints.NotBlank;

public record PhysicsAnalyzeRequest(
        @NotBlank(message = "imageBase64 is required")
        String imageBase64,
        String mimeType,
        String language
) {
}
