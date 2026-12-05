package com.khmerphotomath.backend.math.dto;

import com.khmerphotomath.backend.math.MathStep;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record MathStepDto(
        @NotBlank(message = "Khmer step title is required")
        @Size(max = 1000)
        String titleKm,

        @NotBlank(message = "English step title is required")
        @Size(max = 1000)
        String titleEn,

        @Size(max = 10000)
        String detailKm,

        @Size(max = 10000)
        String detailEn,

        @Size(max = 20000)
        String mathExpression
) {
    public static MathStepDto from(MathStep step) {
        return new MathStepDto(
                step.getTitleKm(),
                step.getTitleEn(),
                step.getDetailKm(),
                step.getDetailEn(),
                step.getMathExpression()
        );
    }

    public MathStep toEntity() {
        return new MathStep(titleKm, titleEn, detailKm, detailEn, mathExpression);
    }
}

