import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { MathAiAnalyzeResponse, MathAiStatusResponse } from '../models/math.model';

@Injectable({ providedIn: 'root' })
export class MathAiService {
  private readonly http = inject(HttpClient);
  private readonly apiBase = '/api/math/ai';

  getStatus(): Observable<MathAiStatusResponse> {
    return this.http.get<MathAiStatusResponse>(`${this.apiBase}/status`);
  }

  analyzeImage(
    imageBase64: string,
    language: 'km' | 'en',
    expression?: string,
    mimeType?: string,
  ): Observable<MathAiAnalyzeResponse> {
    return this.http.post<MathAiAnalyzeResponse>(`${this.apiBase}/analyze`, {
      imageBase64,
      mimeType: mimeType || 'image/png',
      expression: expression?.trim() || undefined,
      language,
    });
  }

  analyzeExpression(expression: string, language: 'km' | 'en'): Observable<MathAiAnalyzeResponse> {
    return this.http.post<MathAiAnalyzeResponse>(`${this.apiBase}/analyze`, {
      expression: expression.trim(),
      language,
    });
  }
}

