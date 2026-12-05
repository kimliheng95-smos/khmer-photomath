package com.khmerphotomath.backend.math;

public class MathProblemNotFoundException extends RuntimeException {
    public MathProblemNotFoundException(Long id) {
        super("Math problem with id " + id + " was not found");
    }
}

