package com.khmerphotomath.backend.math.dto;

import com.khmerphotomath.backend.math.InputSource;
import com.khmerphotomath.backend.math.MathProblem;
import com.khmerphotomath.backend.math.MathTopic;

import java.time.Instant;
import java.util.List;

public record MathProblemResponse(
        Long id,
        String expression,
        InputSource inputSource,
        MathTopic topic,
        String result,
        List<MathStepDto> steps,
        boolean bookmarked,
        Integer confidence,
        Instant createdAt,
        Instant updatedAt
) {
    public static MathProblemResponse from(MathProblem problem) {
        List<MathStepDto> stepDtos = problem.getSteps() == null
                ? List.of()
                : problem.getSteps().stream().map(MathStepDto::from).toList();
        return new MathProblemResponse(
                problem.getId(),
                problem.getExpression(),
                problem.getInputSource(),
                problem.getTopic(),
                problem.getResult(),
                stepDtos,
                problem.isBookmarked(),
                problem.getConfidence(),
                problem.getCreatedAt(),
                problem.getUpdatedAt()
        );
    }
}

