package com.khmerphotomath.backend.config;

import com.khmerphotomath.backend.math.InputSource;
import com.khmerphotomath.backend.math.MathProblem;
import com.khmerphotomath.backend.math.MathProblemRepository;
import com.khmerphotomath.backend.math.MathStep;
import com.khmerphotomath.backend.math.MathTopic;
import com.khmerphotomath.backend.task.Task;
import com.khmerphotomath.backend.task.TaskPriority;
import com.khmerphotomath.backend.task.TaskRepository;
import com.khmerphotomath.backend.task.TaskStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

@Component
@Profile("!test")
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final TaskRepository taskRepository;
    private final MathProblemRepository mathProblemRepository;

    @Override
    public void run(String... args) {
        seedTasksIfEmpty();
        seedMathProblemsIfEmpty();
    }

    private void seedTasksIfEmpty() {
        if (taskRepository.count() > 0) {
            return;
        }

        Task t1 = new Task();
        t1.setTitle("Verify PostgreSQL connection");
        t1.setDescription("Ensure Spring Boot connects cleanly to PostgreSQL via Docker Compose or local port 5432.");
        t1.setStatus(TaskStatus.DONE);
        t1.setPriority(TaskPriority.HIGH);
        t1.setDueDate(LocalDate.now());

        taskRepository.save(t1);
    }

    private void seedMathProblemsIfEmpty() {
        if (mathProblemRepository.count() > 0) {
            return;
        }

        MathProblem p1 = new MathProblem();
        p1.setExpression("lim(x->2)(x^2 - 4)/(x - 2)");
        p1.setInputSource(InputSource.CAMERA);
        p1.setTopic(MathTopic.LIMIT);
        p1.setResult("4");
        p1.setBookmarked(true);
        p1.setConfidence(98);
        p1.setSteps(List.of(
                new MathStep(
                        "ជំនួស x = 2 ដើម្បីពិនិត្យទម្រង់មិនកំណត់",
                        "Substitute x = 2 to check indeterminate form",
                        "ពេលជំនួស x = 2 យើងបានទម្រង់មិនកំណត់ 0/0។",
                        "Direct substitution yields the 0/0 indeterminate form.",
                        "(2² − 4) / (2 − 2) = 0 / 0"
                ),
                new MathStep(
                        "បំបែកផលគុណកត្តា និងសម្រួល",
                        "Factor numerator and cancel common term",
                        "បំបែក x² − 4 = (x − 2)(x + 2) រួចសម្រួលកត្តា (x − 2)។",
                        "Factor x² − 4 = (x − 2)(x + 2) and cancel (x − 2).",
                        "lim(x→2) (x + 2)"
                ),
                new MathStep(
                        "គណនាតម្លៃលីមីតចុងក្រោយ",
                        "Evaluate the simplified limit",
                        "ជំនួស x = 2 ចូលក្នុង (x + 2) ដើម្បីទទួលបានចម្លើយ។",
                        "Substitute x = 2 into (x + 2).",
                        "2 + 2 = 4"
                )
        ));

        MathProblem p2 = new MathProblem();
        p2.setExpression("int[0,2](3x^2 - 2x + 1)dx");
        p2.setInputSource(InputSource.UPLOAD);
        p2.setTopic(MathTopic.INTEGRAL);
        p2.setResult("6");
        p2.setBookmarked(true);
        p2.setConfidence(97);
        p2.setSteps(List.of(
                new MathStep(
                        "រកព្រីមីទីវ F(x) នៃអនុគមន៍",
                        "Find the antiderivative F(x)",
                        "ប្រើរូបមន្ត ∫xⁿ dx = xⁿ⁺¹/(n+1) សម្រាប់តួនីមួយៗ។",
                        "Apply the power rule for integration to each polynomial term.",
                        "F(x) = x³ − x² + x"
                ),
                new MathStep(
                        "អនុវត្តរូបមន្តញូតុន-ឡៃបនីស F(2) − F(0)",
                        "Apply Fundamental Theorem F(2) − F(0)",
                        "គណនា F(2) = 8 − 4 + 2 = 6 និង F(0) = 0។",
                        "Evaluate F(2) = 6 and F(0) = 0, then subtract.",
                        "F(2) − F(0) = 6 − 0 = 6"
                )
        ));

        MathProblem p3 = new MathProblem();
        p3.setExpression("y'' - 5y' + 6y = 0");
        p3.setInputSource(InputSource.KEYBOARD);
        p3.setTopic(MathTopic.DIFFERENTIAL_EQUATION);
        p3.setResult("y = C₁e^(3x) + C₂e^(2x)");
        p3.setBookmarked(true);
        p3.setSteps(List.of(
                new MathStep(
                        "សរសេរសមីការសម្គាល់",
                        "Write the characteristic equation",
                        "ជំនួស y'' ដោយ r², y' ដោយ r និង y ដោយ 1។",
                        "Replace y'' with r², y' with r, and y with 1.",
                        "r² − 5r + 6 = 0"
                ),
                new MathStep(
                        "ដោះស្រាយរកឫសសម្គាល់តាម Δ",
                        "Solve characteristic roots via Δ",
                        "Δ = (−5)² − 4(1)(6) = 1 > 0 នាំឱ្យ r₁ = 3 និង r₂ = 2។",
                        "Δ = 1 > 0 gives two distinct real roots r₁ = 3 and r₂ = 2.",
                        "r₁ = 3,   r₂ = 2"
                ),
                new MathStep(
                        "សរសេរចម្លើយទូទៅនៃសមីការឌីផេរ៉ង់ស្យែល",
                        "Write the general solution",
                        "ដោយ Δ > 0 ចម្លើយទូទៅមានទម្រង់ y = C₁e^(r₁x) + C₂e^(r₂x)។",
                        "For distinct real roots, combine exponential basis solutions.",
                        "y = C₁e^(3x) + C₂e^(2x)"
                )
        ));

        MathProblem p4 = new MathProblem();
        p4.setExpression("z^2 - 4z + 5 = 0");
        p4.setInputSource(InputSource.KEYBOARD);
        p4.setTopic(MathTopic.COMPLEX);
        p4.setResult("z₁ = 2 + i, z₂ = 2 − i");
        p4.setBookmarked(false);
        p4.setSteps(List.of(
                new MathStep(
                        "គណនាឌីស្គ្រីមីណង់ Δ ក្នុងសំណុំកុំផ្លិច ℂ",
                        "Compute discriminant Δ in ℂ",
                        "សមីការមាន a = 1, b = −4, c = 5 នោះ Δ = (−4)² − 4(1)(5) = −4 < 0។",
                        "With a = 1, b = −4, c = 5, Δ = 16 − 20 = −4 = (2i)².",
                        "Δ = −4 = (2i)²"
                ),
                new MathStep(
                        "គណនាឫសកុំផ្លិចឆ្លាស់គ្នា z₁ និង z₂",
                        "Find the complex conjugate roots",
                        "ប្រើរូបមន្ត z = (−b ± i√|Δ|) / (2a)។",
                        "Apply z = (4 ± 2i) / 2.",
                        "z₁ = 2 + i,   z₂ = 2 − i"
                )
        ));

        mathProblemRepository.saveAll(List.of(p1, p2, p3, p4));
    }
}
