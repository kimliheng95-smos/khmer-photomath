import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { Task } from './models/task.model';

describe('App', () => {
  let httpMock: HttpTestingController;

  const sampleTasks: Task[] = [
    {
      id: 1,
      title: 'Test PostgreSQL integration',
      description: 'Verify REST API persistence',
      status: 'TODO',
      priority: 'HIGH',
      dueDate: '2026-12-10',
      createdAt: '2026-12-04T10:00:00Z',
      updatedAt: '2026-12-04T10:00:00Z',
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create the app and load tasks', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/tasks');
    expect(req.request.method).toBe('GET');
    req.flush(sampleTasks);

    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Task Workspace');
    expect(compiled.textContent).toContain('Test PostgreSQL integration');
  });

  it('should create a new task when form is submitted', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    httpMock.expectOne('/api/tasks').flush(sampleTasks);
    await fixture.whenStable();

    const app = fixture.componentInstance;
    app.taskForm.setValue({
      title: 'Add Angular CRUD tests',
      description: 'Verify POST /api/tasks call',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      dueDate: '2026-12-15',
    });

    app.submitForm();

    const postReq = httpMock.expectOne('/api/tasks');
    expect(postReq.request.method).toBe('POST');
    expect(postReq.request.body.title).toBe('Add Angular CRUD tests');

    const created: Task = {
      id: 2,
      title: 'Add Angular CRUD tests',
      description: 'Verify POST /api/tasks call',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      dueDate: '2026-12-15',
      createdAt: '2026-12-04T11:00:00Z',
      updatedAt: '2026-12-04T11:00:00Z',
    };
    postReq.flush(created);

    const reloadReq = httpMock.expectOne('/api/tasks');
    reloadReq.flush([created, ...sampleTasks]);

    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Add Angular CRUD tests');
  });
});
