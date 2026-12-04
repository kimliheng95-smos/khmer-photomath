import { CommonModule, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import {
  ApiErrorResponse,
  Task,
  TaskPriority,
  TaskRequest,
  TaskStatus,
} from './models/task.model';
import { TaskService } from './services/task.service';

type StatusFilter = TaskStatus | 'ALL';

@Component({
  selector: 'app-root',
  imports: [CommonModule, ReactiveFormsModule, DatePipe],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly taskService = inject(TaskService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchInput$ = new Subject<string>();

  readonly tasks = signal<Task[]>([]);
  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);
  readonly busyTaskId = signal<number | null>(null);
  readonly editingTaskId = signal<number | null>(null);
  readonly confirmDeleteId = signal<number | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly statusFilter = signal<StatusFilter>('ALL');
  readonly searchQuery = signal<string>('');

  readonly totalCount = computed(() => this.tasks().length);
  readonly todoCount = computed(() => this.tasks().filter((t) => t.status === 'TODO').length);
  readonly inProgressCount = computed(
    () => this.tasks().filter((t) => t.status === 'IN_PROGRESS').length,
  );
  readonly doneCount = computed(() => this.tasks().filter((t) => t.status === 'DONE').length);
  readonly isEditing = computed(() => this.editingTaskId() !== null);

  readonly statusOptions: { value: TaskStatus; label: string }[] = [
    { value: 'TODO', label: 'To Do' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'DONE', label: 'Done' },
  ];

  readonly filterTabs: { value: StatusFilter; label: string }[] = [
    { value: 'ALL', label: 'All' },
    { value: 'TODO', label: 'To Do' },
    { value: 'IN_PROGRESS', label: 'In Progress' },
    { value: 'DONE', label: 'Done' },
  ];

  readonly priorityOptions: { value: TaskPriority; label: string }[] = [
    { value: 'LOW', label: 'Low' },
    { value: 'MEDIUM', label: 'Medium' },
    { value: 'HIGH', label: 'High' },
  ];

  readonly taskForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(150)]],
    description: ['', [Validators.maxLength(1000)]],
    status: ['TODO' as TaskStatus, [Validators.required]],
    priority: ['MEDIUM' as TaskPriority, [Validators.required]],
    dueDate: [''],
  });

  ngOnInit(): void {
    this.searchInput$
      .pipe(debounceTime(250), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((query) => {
        this.searchQuery.set(query);
        this.loadTasks();
      });

    this.loadTasks();
  }

  loadTasks(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.taskService
      .list({
        status: this.statusFilter(),
        q: this.searchQuery(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (items) => {
          this.tasks.set(items);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          this.loading.set(false);
          this.errorMessage.set(this.extractErrorMessage(err, 'Unable to reach the Spring Boot API at /api/tasks. Make sure PostgreSQL and the backend server are running.'));
        },
      });
  }

  onSearchChange(value: string): void {
    this.searchInput$.next(value);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.searchInput$.next('');
    this.loadTasks();
  }

  setStatusFilter(filter: StatusFilter): void {
    if (this.statusFilter() === filter) {
      return;
    }
    this.statusFilter.set(filter);
    this.loadTasks();
  }

  submitForm(): void {
    if (this.taskForm.invalid) {
      this.taskForm.markAllAsTouched();
      return;
    }

    const raw = this.taskForm.getRawValue();
    const payload: TaskRequest = {
      title: raw.title.trim(),
      description: raw.description.trim() ? raw.description.trim() : null,
      status: raw.status,
      priority: raw.priority,
      dueDate: raw.dueDate ? raw.dueDate : null,
    };

    if (!payload.title) {
      this.taskForm.controls.title.setErrors({ required: true });
      this.taskForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const editId = this.editingTaskId();
    const request$ =
      editId === null ? this.taskService.create(payload) : this.taskService.update(editId, payload);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.saving.set(false);
        this.resetForm();
        this.successMessage.set(editId === null ? 'Task created.' : 'Task updated.');
        this.loadTasks();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(this.extractErrorMessage(err, 'Failed to save task.'));
      },
    });
  }

  startEdit(task: Task): void {
    this.editingTaskId.set(task.id);
    this.confirmDeleteId.set(null);
    this.successMessage.set(null);
    this.errorMessage.set(null);
    this.taskForm.setValue({
      title: task.title,
      description: task.description ?? '',
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ?? '',
    });
  }

  cancelEdit(): void {
    this.resetForm();
  }

  changeTaskStatus(task: Task, newStatus: TaskStatus): void {
    if (task.status === newStatus) {
      return;
    }
    this.busyTaskId.set(task.id);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.taskService
      .updateStatus(task.id, newStatus)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busyTaskId.set(null);
          this.successMessage.set(`Moved "${task.title}" to ${this.formatStatus(newStatus)}.`);
          this.loadTasks();
        },
        error: (err: unknown) => {
          this.busyTaskId.set(null);
          this.errorMessage.set(this.extractErrorMessage(err, 'Failed to update status.'));
        },
      });
  }

  requestDelete(id: number): void {
    this.confirmDeleteId.set(id);
  }

  cancelDelete(): void {
    this.confirmDeleteId.set(null);
  }

  confirmDelete(task: Task): void {
    this.busyTaskId.set(task.id);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.taskService
      .delete(task.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.busyTaskId.set(null);
          this.confirmDeleteId.set(null);
          if (this.editingTaskId() === task.id) {
            this.resetForm();
          }
          this.successMessage.set(`Deleted "${task.title}".`);
          this.loadTasks();
        },
        error: (err: unknown) => {
          this.busyTaskId.set(null);
          this.errorMessage.set(this.extractErrorMessage(err, 'Failed to delete task.'));
        },
      });
  }

  formatStatus(status: TaskStatus): string {
    switch (status) {
      case 'TODO':
        return 'To Do';
      case 'IN_PROGRESS':
        return 'In Progress';
      case 'DONE':
        return 'Done';
    }
  }

  statusBadgeClass(status: TaskStatus): string {
    switch (status) {
      case 'TODO':
        return 'bg-slate-100 text-slate-700 ring-slate-200';
      case 'IN_PROGRESS':
        return 'bg-sky-50 text-sky-700 ring-sky-200';
      case 'DONE':
        return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    }
  }

  priorityBadgeClass(priority: TaskPriority): string {
    switch (priority) {
      case 'LOW':
        return 'bg-slate-100 text-slate-600 ring-slate-200';
      case 'MEDIUM':
        return 'bg-amber-50 text-amber-700 ring-amber-200';
      case 'HIGH':
        return 'bg-rose-50 text-rose-700 ring-rose-200';
    }
  }

  private resetForm(): void {
    this.editingTaskId.set(null);
    this.taskForm.reset({
      title: '',
      description: '',
      status: 'TODO',
      priority: 'MEDIUM',
      dueDate: '',
    });
  }

  private extractErrorMessage(err: unknown, fallback: string): string {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 0) {
        return fallback;
      }
      const body = err.error as Partial<ApiErrorResponse> | null;
      if (body?.fieldErrors) {
        const firstFieldError = Object.values(body.fieldErrors)[0];
        if (firstFieldError) {
          return firstFieldError;
        }
      }
      if (body?.message) {
        return body.message;
      }
    }
    return fallback;
  }
}
