package com.khmerphotomath.backend.physics.dto;

import java.util.List;

public record PhysicsAnalyzeResponse(
        String chapter,
        String titleKm,
        String titleEn,
        String problemText,
        String equation,
        String finalValue,
        String unit,
        int confidence,
        List<PhysicsStepDto> steps
) {
    public record PhysicsStepDto(
            String titleKm,
            String titleEn,
            String expression,
            String explanationKm,
            String explanationEn
    ) {
    }
}
