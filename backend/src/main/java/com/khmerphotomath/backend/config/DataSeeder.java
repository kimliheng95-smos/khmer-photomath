package com.khmerphotomath.backend.config;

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

    @Override
    public void run(String... args) {
        if (taskRepository.count() > 0) {
            return;
        }

        Task t1 = new Task();
        t1.setTitle("Verify PostgreSQL connection");
        t1.setDescription("Ensure Spring Boot connects cleanly to PostgreSQL via Docker Compose or local port 5432.");
        t1.setStatus(TaskStatus.DONE);
        t1.setPriority(TaskPriority.HIGH);
        t1.setDueDate(LocalDate.now());

        Task t2 = new Task();
        t2.setTitle("Explore Angular + Spring Boot CRUD endpoints");
        t2.setDescription("Create, filter, update, and delete tasks persisted in PostgreSQL.");
        t2.setStatus(TaskStatus.IN_PROGRESS);
        t2.setPriority(TaskPriority.MEDIUM);
        t2.setDueDate(LocalDate.now().plusDays(2));

        Task t3 = new Task();
        t3.setTitle("Customize domain entities for your application");
        t3.setDescription("Extend the Task starter model or add new modules tailored to your project requirements.");
        t3.setStatus(TaskStatus.TODO);
        t3.setPriority(TaskPriority.LOW);
        t3.setDueDate(LocalDate.now().plusDays(5));

        taskRepository.saveAll(List.of(t1, t2, t3));
    }
}

