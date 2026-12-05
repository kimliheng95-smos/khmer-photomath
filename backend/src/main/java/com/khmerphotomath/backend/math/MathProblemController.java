package com.khmerphotomath.backend.math;

import com.khmerphotomath.backend.math.dto.BookmarkUpdateRequest;
import com.khmerphotomath.backend.math.dto.MathProblemRequest;
import com.khmerphotomath.backend.math.dto.MathProblemResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/math/problems")
@RequiredArgsConstructor
public class MathProblemController {

    private final MathProblemService service;

    @GetMapping
    public List<MathProblemResponse> list(
            @RequestParam(required = false) MathTopic topic,
            @RequestParam(required = false) Boolean bookmarked,
            @RequestParam(required = false) String q
    ) {
        return service.findAll(topic, bookmarked, q);
    }

    @GetMapping("/{id}")
    public MathProblemResponse getById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    public ResponseEntity<MathProblemResponse> create(@Valid @RequestBody MathProblemRequest request) {
        MathProblemResponse created = service.create(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(created.id())
                .toUri();
        return ResponseEntity.created(location).body(created);
    }

    @PatchMapping("/{id}/bookmark")
    public MathProblemResponse updateBookmark(
            @PathVariable Long id,
            @Valid @RequestBody BookmarkUpdateRequest request
    ) {
        return service.updateBookmark(id, request.bookmarked());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

