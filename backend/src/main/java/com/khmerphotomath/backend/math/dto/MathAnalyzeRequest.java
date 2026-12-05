package com.khmerphotomath.backend.math.dto;

public record MathAnalyzeRequest(
        String imageBase64,
        String mimeType,
        String expression,
        String language
) {
    public boolean hasImage() {
        return imageBase64 != null && !imageBase64.isBlank();
    }

    public boolean hasExpression() {
        return expression != null && !expression.isBlank();
    }
}

