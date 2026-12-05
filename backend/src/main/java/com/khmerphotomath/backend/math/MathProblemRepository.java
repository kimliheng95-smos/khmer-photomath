package com.khmerphotomath.backend.math;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface MathProblemRepository extends JpaRepository<MathProblem, Long>, JpaSpecificationExecutor<MathProblem> {
}

