package com.khmerphotomath.backend.math;

import com.khmerphotomath.backend.math.dto.MathProblemRequest;
import com.khmerphotomath.backend.math.dto.MathProblemResponse;
import com.khmerphotomath.backend.math.dto.MathStepDto;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MathProblemService {

    private static final Sort DEFAULT_SORT = Sort.by(
            Sort.Order.desc("createdAt"),
            Sort.Order.desc("id")
    );

    private final MathProblemRepository repository;

    @Transactional(readOnly = true)
    public List<MathProblemResponse> findAll(MathTopic topic, Boolean bookmarked, String search) {
        Specification<MathProblem> spec = buildSpec(topic, bookmarked, search);
        return repository.findAll(spec, DEFAULT_SORT)
                .stream()
                .map(MathProblemResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public MathProblemResponse findById(Long id) {
        return MathProblemResponse.from(getExisting(id));
    }

    @Transactional
    public MathProblemResponse create(MathProblemRequest request) {
        MathProblem problem = new MathProblem();
        problem.setExpression(request.expression().trim());
        problem.setInputSource(request.inputSource() != null ? request.inputSource() : InputSource.KEYBOARD);
        problem.setTopic(request.topic() != null ? request.topic() : MathTopic.LIMIT);
        problem.setResult(request.result().trim());
        problem.setBookmarked(Boolean.TRUE.equals(request.bookmarked()));
        problem.setConfidence(request.confidence());

        List<MathStep> steps = new ArrayList<>();
        if (request.steps() != null) {
            for (MathStepDto dto : request.steps()) {
                steps.add(dto.toEntity());
            }
        }
        problem.setSteps(steps);

        return MathProblemResponse.from(repository.save(problem));
    }

    @Transactional
    public MathProblemResponse updateBookmark(Long id, boolean bookmarked) {
        MathProblem problem = getExisting(id);
        problem.setBookmarked(bookmarked);
        return MathProblemResponse.from(repository.save(problem));
    }

    @Transactional
    public void delete(Long id) {
        MathProblem problem = getExisting(id);
        repository.delete(problem);
    }

    private MathProblem getExisting(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new MathProblemNotFoundException(id));
    }

    private Specification<MathProblem> buildSpec(MathTopic topic, Boolean bookmarked, String search) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (topic != null) {
                predicates.add(cb.equal(root.get("topic"), topic));
            }
            if (bookmarked != null) {
                predicates.add(cb.equal(root.get("bookmarked"), bookmarked));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("expression")), pattern),
                        cb.like(cb.lower(root.get("result")), pattern)
                ));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}

