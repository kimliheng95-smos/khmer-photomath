import { HttpClient, HttpParams } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, Observable, of, tap } from 'rxjs';
import {
  GRADE12_TOPICS,
  InputSource,
  MathProblem,
  MathProblemRequest,
  MathTopic,
} from '../models/math.model';
import { Grade12ScopeError, MathSolverService } from './math-solver.service';

const STORAGE_KEY = 'kpm_grade12_history_v2';

const FALLBACK_SEED: MathProblem[] = [
  {
    id: 201,
    expression: 'lim(x->2)(x^2 - 4)/(x - 2)',
    inputSource: 'CAMERA',
    topic: 'LIMIT',
    result: '4',
    bookmarked: true,
    confidence: 99,
    createdAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
    steps: [
      {
        titleKm: 'ពិនិត្យទម្រង់មិនកំណត់ត្រង់ x = 2',
        titleEn: 'Detect indeterminate form at x = 2',
        detailKm: 'ជំនួស x = 2 នាំឱ្យមានទម្រង់ 0/0 ដូច្នេះត្រូវបំបែកកត្តា (x − 2)(x + 2)។',
        detailEn: 'Direct substitution yields 0/0; factor numerator into (x − 2)(x + 2).',
        mathExpression: 'lim(x→2) (x − 2)(x + 2) / (x − 2)',
      },
      {
        titleKm: 'សម្រួលកត្តា និងគណនាលីមីត',
        titleEn: 'Cancel common factor and evaluate',
        detailKm: 'សម្រួល (x − 2) រួចជំនួស x = 2 ចូល (x + 2)។',
        detailEn: 'Cancel (x − 2) and substitute x = 2 into (x + 2).',
        mathExpression: 'lim(x→2) (x + 2) = 4',
      },
    ],
  },
  {
    id: 202,
    expression: 'int[0,2](3x^2 - 2x + 1)dx',
    inputSource: 'UPLOAD',
    topic: 'INTEGRAL',
    result: '6',
    bookmarked: true,
    confidence: 98,
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    steps: [
      {
        titleKm: 'រកព្រីមីទីវ F(x) តាមរូបមន្ត ∫xⁿ dx = xⁿ⁺¹ / (n + 1)',
        titleEn: 'Find the antiderivative F(x)',
        detailKm: 'គណនាព្រីមីទីវនៃតួនីមួយៗក្នុងពហុធា។',
        detailEn: 'Integrate each term of the polynomial individually.',
        mathExpression: 'F(x) = x³ − x² + x',
      },
      {
        titleKm: 'អនុវត្តរូបមន្តញូតុន-ឡៃបនីស F(2) − F(0)',
        titleEn: 'Apply Fundamental Theorem F(2) − F(0)',
        detailKm: 'គណនា F(2) = 6 និង F(0) = 0 រួចដកគ្នា។',
        detailEn: 'Evaluate F(2) = 6 and F(0) = 0, then subtract.',
        mathExpression: '6 − 0 = 6',
      },
    ],
  },
  {
    id: 203,
    expression: "y'' - 5y' + 6y = 0",
    inputSource: 'KEYBOARD',
    topic: 'DIFFERENTIAL_EQUATION',
    result: 'y = C₁e^(3x) + C₂e^(2x)',
    bookmarked: true,
    confidence: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
    steps: [
      {
        titleKm: 'សរសេរសមីការសម្គាល់ r² − 5r + 6 = 0',
        titleEn: 'Write characteristic equation r² − 5r + 6 = 0',
        detailKm: 'គណនាឌីស្គ្រីមីណង់ Δ = (−5)² − 4(1)(6) = 1 > 0។',
        detailEn: 'Compute discriminant Δ = 25 − 24 = 1 > 0.',
        mathExpression: 'r₁ = 3,   r₂ = 2',
      },
      {
        titleKm: 'សរសេរចម្លើយទូទៅនៃសមីការឌីផេរ៉ង់ស្យែល',
        titleEn: 'Write the general solution',
        detailKm: 'ដោយ Δ > 0 ចម្លើយទូទៅមានទម្រង់ y = C₁e^(r₁x) + C₂e^(r₂x)។',
        detailEn: 'Combine exponential basis solutions for distinct real roots.',
        mathExpression: 'y = C₁e^(3x) + C₂e^(2x)',
      },
    ],
  },
  {
    id: 204,
    expression: 'z^2 - 4z + 5 = 0',
    inputSource: 'KEYBOARD',
    topic: 'COMPLEX',
    result: 'z₁ = 2 + i, z₂ = 2 − i',
    bookmarked: false,
    confidence: null,
    createdAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
    steps: [
      {
        titleKm: 'គណនាឌីស្គ្រីមីណង់ Δ ក្នុងសំណុំកុំផ្លិច ℂ',
        titleEn: 'Compute discriminant Δ in ℂ',
        detailKm: 'Δ = (−4)² − 4(1)(5) = −4 = (2i)²។',
        detailEn: 'Δ = 16 − 20 = −4 = (2i)².',
        mathExpression: 'Δ = (2i)²',
      },
      {
        titleKm: 'គណនាឫសកុំផ្លិចឆ្លាស់គ្នា z₁ និង z₂',
        titleEn: 'Compute complex conjugate roots',
        detailKm: 'ប្រើរូបមន្ត z = (−b ± i√|Δ|) / (2a)។',
        detailEn: 'Apply quadratic formula z = (4 ± 2i) / 2.',
        mathExpression: 'z₁ = 2 + i,   z₂ = 2 − i',
      },
    ],
  },
];

@Injectable({ providedIn: 'root' })
export class MathHistoryService {
  private readonly http = inject(HttpClient);
  private readonly solver = inject(MathSolverService);
  private readonly apiUrl = '/api/math/problems';

  readonly problems = signal<MathProblem[]>([]);
  readonly selectedProblem = signal<MathProblem | null>(null);
  readonly loading = signal<boolean>(false);
  readonly saving = signal<boolean>(false);
  readonly backendOnline = signal<boolean>(false);
  readonly solveError = signal<string | null>(null);
  readonly isOutOfGrade12Scope = signal<boolean>(false);

  readonly totalCount = computed(() => this.problems().length);
  readonly bookmarkedCount = computed(() => this.problems().filter((p) => p.bookmarked).length);
  readonly scanCount = computed(
    () => this.problems().filter((p) => p.inputSource === 'CAMERA' || p.inputSource === 'UPLOAD').length,
  );

  loadHistory(filters?: { topic?: MathTopic | 'ALL'; bookmarked?: boolean; q?: string }): void {
    this.loading.set(true);
    let params = new HttpParams();
    if (filters?.topic && filters.topic !== 'ALL') {
      params = params.set('topic', filters.topic);
    }
    if (filters?.bookmarked !== undefined) {
      params = params.set('bookmarked', String(filters.bookmarked));
    }
    if (filters?.q?.trim()) {
      params = params.set('q', filters.q.trim());
    }

    this.http
      .get<MathProblem[]>(this.apiUrl, { params })
      .pipe(
        tap(() => this.backendOnline.set(true)),
        catchError(() => {
          this.backendOnline.set(false);
          return of(this.readLocalHistory());
        }),
      )
      .subscribe((items) => {
        const grade12Only = items.filter((item) => GRADE12_TOPICS.includes(item.topic));
        const enriched = grade12Only.map((item) => this.attachGraph(item));
        this.problems.set(enriched);
        if (!this.selectedProblem() && enriched.length > 0) {
          this.selectedProblem.set(enriched[0]);
        }
        this.loading.set(false);
      });
  }

  solveAndSave(
    expression: string,
    inputSource: InputSource,
    confidence: number | null = null,
  ): Observable<MathProblem | null> {
    this.solveError.set(null);
    this.isOutOfGrade12Scope.set(false);

    let solved;
    try {
      solved = this.solver.solve(expression);
    } catch (err) {
      if (err instanceof Grade12ScopeError) {
        this.isOutOfGrade12Scope.set(true);
      } else {
        const msg = err instanceof Error ? err.message : 'Unable to solve expression.';
        this.solveError.set(msg);
      }
      return of(null);
    }

    const request: MathProblemRequest = {
      expression: solved.expression,
      inputSource,
      topic: solved.topic,
      result: solved.result,
      steps: solved.steps,
      bookmarked: false,
      confidence,
    };

    this.saving.set(true);

    if (!this.backendOnline()) {
      const localProblem = this.saveLocally(request, solved.graph);
      this.saving.set(false);
      return of(localProblem);
    }

    return this.http.post<MathProblem>(this.apiUrl, request).pipe(
      tap((saved) => {
        this.backendOnline.set(true);
        const withGraph: MathProblem = { ...saved, graph: solved.graph };
        this.problems.update((list) => [withGraph, ...list]);
        this.selectedProblem.set(withGraph);
        this.saving.set(false);
      }),
      catchError(() => {
        this.backendOnline.set(false);
        const localProblem = this.saveLocally(request, solved.graph);
        this.saving.set(false);
        return of(localProblem);
      }),
    );
  }

  private saveLocally(
    request: MathProblemRequest,
    graph: MathProblem['graph'],
  ): MathProblem {
    const now = new Date().toISOString();
    const localProblem: MathProblem = {
      id: Date.now(),
      expression: request.expression,
      inputSource: request.inputSource,
      topic: request.topic,
      result: request.result,
      steps: request.steps,
      bookmarked: false,
      confidence: request.confidence,
      createdAt: now,
      updatedAt: now,
      graph,
    };
    this.problems.update((list) => {
      const updated = [localProblem, ...list];
      this.writeLocalHistory(updated);
      return updated;
    });
    this.selectedProblem.set(localProblem);
    return localProblem;
  }

  selectProblem(problem: MathProblem): void {
    this.solveError.set(null);
    this.isOutOfGrade12Scope.set(false);
    this.selectedProblem.set(this.attachGraph(problem));
  }

  toggleBookmark(problem: MathProblem): void {
    const nextValue = !problem.bookmarked;

    const applyUpdate = (updated: MathProblem) => {
      const enriched = this.attachGraph(updated);
      this.problems.update((list) => {
        const nextList = list.map((p) => (p.id === enriched.id ? enriched : p));
        if (!this.backendOnline()) {
          this.writeLocalHistory(nextList);
        }
        return nextList;
      });
      if (this.selectedProblem()?.id === enriched.id) {
        this.selectedProblem.set(enriched);
      }
    };

    if (!this.backendOnline()) {
      applyUpdate({
        ...problem,
        bookmarked: nextValue,
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    this.http
      .patch<MathProblem>(`${this.apiUrl}/${problem.id}/bookmark`, { bookmarked: nextValue })
      .pipe(
        tap(() => this.backendOnline.set(true)),
        catchError(() => {
          this.backendOnline.set(false);
          return of({
            ...problem,
            bookmarked: nextValue,
            updatedAt: new Date().toISOString(),
          });
        }),
      )
      .subscribe(applyUpdate);
  }

  deleteProblem(id: number): void {
    const removeLocally = () => {
      this.problems.update((list) => {
        const nextList = list.filter((p) => p.id !== id);
        if (!this.backendOnline()) {
          this.writeLocalHistory(nextList);
        }
        return nextList;
      });
      if (this.selectedProblem()?.id === id) {
        const remaining = this.problems();
        this.selectedProblem.set(remaining.length > 0 ? remaining[0] : null);
      }
    };

    if (!this.backendOnline()) {
      removeLocally();
      return;
    }

    this.http
      .delete<void>(`${this.apiUrl}/${id}`)
      .pipe(
        tap(() => this.backendOnline.set(true)),
        catchError(() => {
          this.backendOnline.set(false);
          return of(undefined);
        }),
      )
      .subscribe(() => removeLocally());
  }

  private attachGraph(problem: MathProblem): MathProblem {
    if (problem.graph !== undefined) {
      return problem;
    }
    return {
      ...problem,
      graph: this.solver.tryBuildGraph(problem.expression),
    };
  }

  private readLocalHistory(): MathProblem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MathProblem[];
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return FALLBACK_SEED;
  }

  private writeLocalHistory(list: MathProblem[]): void {
    try {
      const serializable = list.map(({ graph: _graph, ...rest }) => rest);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage errors
    }
  }
}
