package com.khmerphotomath.backend.math.dto;

import jakarta.validation.constraints.NotNull;

public record BookmarkUpdateRequest(
        @NotNull(message = "Bookmarked flag is required")
        Boolean bookmarked
) {
}

