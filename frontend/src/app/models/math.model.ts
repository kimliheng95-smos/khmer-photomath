export type InputSource = 'CAMERA' | 'UPLOAD' | 'KEYBOARD';

export type MathTopic =
  | 'LIMIT'
  | 'PROBABILITY'
  | 'COMPLEX'
  | 'INTEGRAL'
  | 'DIFFERENTIAL_EQUATION'
  | 'FUNCTION'
  | 'GEOMETRY';

export const GRADE12_TOPICS: MathTopic[] = [
  'LIMIT',
  'PROBABILITY',
  'COMPLEX',
  'INTEGRAL',
  'DIFFERENTIAL_EQUATION',
  'FUNCTION',
  'GEOMETRY',
];

export interface MathStep {
  titleKm: string;
  titleEn: string;
  detailKm: string;
  detailEn: string;
  mathExpression: string;
}

export interface GraphPoint {
  x: number;
  y: number;
}

export interface MathGraphData {
  label: string;
  points: GraphPoint[];
  roots: number[];
  yIntercept: number | null;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface MathProblem {
  id: number;
  expression: string;
  inputSource: InputSource;
  topic: MathTopic;
  result: string;
  steps: MathStep[];
  bookmarked: boolean;
  confidence: number | null;
  createdAt: string;
  updatedAt: string;
  graph?: MathGraphData | null;
  aiPowered?: boolean;
  chapterSectionKm?: string;
  chapterSectionEn?: string;
  formulaUsed?: string;
}

export interface MathProblemRequest {
  expression: string;
  inputSource: InputSource;
  topic: MathTopic;
  result: string;
  steps: MathStep[];
  bookmarked: boolean;
  confidence: number | null;
}

export interface MathAiAnalyzeResponse {
  grade12: boolean;
  scopeMessageKm: string;
  scopeMessageEn: string;
  topic: MathTopic;
  chapterSectionKm: string;
  chapterSectionEn: string;
  titleKm: string;
  titleEn: string;
  expression: string;
  formulaUsed: string;
  result: string;
  confidence: number;
  steps: MathStep[];
}

export interface MathAiStatusResponse {
  configured: boolean;
  model: string;
  grade: number;
  chapters: number;
}

export interface SolvedMathResult {
  expression: string;
  normalizedExpression: string;
  topic: MathTopic;
  result: string;
  steps: MathStep[];
  graph: MathGraphData | null;
}

export interface SampleMathPhoto {
  id: string;
  labelKm: string;
  labelEn: string;
  topic: MathTopic;
  expression: string;
  displayLatexLike: string;
  confidence: number;
  paperTint: string;
}
