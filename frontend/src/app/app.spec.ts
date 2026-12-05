import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { MathProblem } from './models/math.model';

describe('Khmer PhotoMath Grade 12 App', () => {
  let httpMock: HttpTestingController;

  const sampleProblems: MathProblem[] = [
    {
      id: 1,
      expression: 'lim(x->2)(x^2 - 4)/(x - 2)',
      inputSource: 'CAMERA',
      topic: 'LIMIT',
      result: '4',
      bookmarked: true,
      confidence: 99,
      createdAt: '2026-12-05T06:00:00Z',
      updatedAt: '2026-12-05T06:00:00Z',
      steps: [
        {
          titleKm: 'សម្រួលកត្តា និងគណនាលីមីត',
          titleEn: 'Factor and cancel common term',
          detailKm: 'បំបែក (x − 2)(x + 2) រួចសម្រួល (x − 2)',
          detailEn: 'Factor (x − 2)(x + 2) and cancel (x − 2)',
          mathExpression: 'lim(x→2)(x + 2) = 4',
        },
      ],
    },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should render Grade 12 Khmer PhotoMath header and load Grade 12 history', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const req = httpMock.expectOne('/api/math/problems');
    expect(req.request.method).toBe('GET');
    req.flush(sampleProblems);

    await fixture.whenStable();
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Khmer PhotoMath');
    expect(fixture.componentInstance.history.backendOnline()).toBe(true);
    expect(fixture.componentInstance.history.totalCount()).toBe(1);
  });

  it('should switch between Khmer and English Grade 12 topic labels', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    httpMock.expectOne('/api/math/problems').flush(sampleProblems);
    await fixture.whenStable();

    const app = fixture.componentInstance;
    app.i18n.setLang('en');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Differential Eq');

    app.i18n.setLang('km');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('សមីការឌីផេរ៉ង់ស្យែល');
  });
});
