package com.khmerphotomath.backend.math.dto;

import com.khmerphotomath.backend.math.MathTopic;

import java.util.List;

public record MathAnalyzeResponse(
        boolean grade12,
        String scopeMessageKm,
        String scopeMessageEn,
        MathTopic topic,
        String chapterSectionKm,
        String chapterSectionEn,
        String titleKm,
        String titleEn,
        String expression,
        String formulaUsed,
        String result,
        int confidence,
        List<MathStepDto> steps,
        MathGraphSpecDto graph
) {
}

