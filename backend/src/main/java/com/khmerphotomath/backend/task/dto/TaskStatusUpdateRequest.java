package com.khmerphotomath.backend.task.dto;

import com.khmerphotomath.backend.task.TaskStatus;
import jakarta.validation.constraints.NotNull;

public record TaskStatusUpdateRequest(
        @NotNull(message = "Status is required")
        TaskStatus status
) {
}

