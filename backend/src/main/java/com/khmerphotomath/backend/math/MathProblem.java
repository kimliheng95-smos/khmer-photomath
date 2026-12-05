package com.khmerphotomath.backend.math;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "math_problems")
@Getter
@Setter
@NoArgsConstructor
public class MathProblem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String expression;

    @Enumerated(EnumType.STRING)
    @Column(name = "input_source", nullable = false, length = 20)
    private InputSource inputSource = InputSource.KEYBOARD;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private MathTopic topic = MathTopic.LIMIT;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String result;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "math_problem_steps", joinColumns = @JoinColumn(name = "problem_id"))
    @OrderColumn(name = "step_order")
    private List<MathStep> steps = new ArrayList<>();

    @Column(nullable = false)
    private boolean bookmarked = false;

    private Integer confidence;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.inputSource == null) {
            this.inputSource = InputSource.KEYBOARD;
        }
        if (this.topic == null) {
            this.topic = MathTopic.LIMIT;
        }
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }
}

