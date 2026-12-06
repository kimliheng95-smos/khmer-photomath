package com.khmerphotomath.backend.math.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

/**
 * Optional "សង់ក្រាប" plot specification returned by the AI so the frontend can draw the graph.
 * Expressions use plain math syntax (x, t, pi, sqrt(), ln(), sin() ... and ^ for powers).
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record MathGraphSpecDto(
        String title,
        Double xMin,
        Double xMax,
        Double yMin,
        Double yMax,
        List<Curve> curves,
        List<VerticalLine> verticals,
        List<Point> points
) {

    /** A curve y = expr(x) or a parametric curve (xExpr(t), yExpr(t)); style: curve | asymptote | tangent. */
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Curve(
            String label,
            String expr,
            String xExpr,
            String yExpr,
            Double tMin,
            Double tMax,
            String style
    ) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record VerticalLine(String label, Double x, String style) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Point(String label, Double x, Double y) {
    }
}

