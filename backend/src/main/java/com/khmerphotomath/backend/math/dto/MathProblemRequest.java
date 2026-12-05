package com.khmerphotomath.backend.math.dto;

import com.khmerphotomath.backend.math.InputSource;
import com.khmerphotomath.backend.math.MathTopic;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record MathProblemRequest(
        @NotBlank(message = "Expression is required")
        @Size(max = 10000, message = "Expression must be at most 10000 characters")
        String expression,

        InputSource inputSource,

        MathTopic topic,

        @NotBlank(message = "Result is required")
        @Size(max = 10000, message = "Result must be at most 10000 characters")
        String result,

        List<@Valid MathStepDto> steps,

        Boolean bookmarked,

        @Min(0)
        @Max(100)
        Integer confidence
) {
}
