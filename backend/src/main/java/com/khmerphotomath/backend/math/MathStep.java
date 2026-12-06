package com.khmerphotomath.backend.math;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MathStep {

    @Column(name = "title_km", nullable = false, columnDefinition = "TEXT")
    private String titleKm;

    @Column(name = "title_en", nullable = false, columnDefinition = "TEXT")
    private String titleEn;

    @Column(name = "detail_km", columnDefinition = "TEXT")
    private String detailKm;

    @Column(name = "detail_en", columnDefinition = "TEXT")
    private String detailEn;

    @Column(name = "math_expression", columnDefinition = "TEXT")
    private String mathExpression;
}

