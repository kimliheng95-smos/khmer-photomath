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

    @Column(name = "title_km", nullable = false, length = 250)
    private String titleKm;

    @Column(name = "title_en", nullable = false, length = 250)
    private String titleEn;

    @Column(name = "detail_km", length = 1000)
    private String detailKm;

    @Column(name = "detail_en", length = 1000)
    private String detailEn;

    @Column(name = "math_expression", length = 500)
    private String mathExpression;
}

