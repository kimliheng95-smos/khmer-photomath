import { Injectable, signal } from '@angular/core';
import { InputSource, MathTopic } from '../models/math.model';

export type AppLanguage = 'km' | 'en';
export type NumeralMode = 'arabic' | 'khmer';

const KHMER_DIGITS = ['០', '១', '២', '៣', '៤', '៥', '៦', '៧', '៨', '៩'];

export type TranslationKey =
  | 'appTitle'
  | 'appSubtitle'
  | 'grade12Badge'
  | 'navMath'
  | 'navScan'
  | 'navKeyboard'
  | 'navPhysics'
  | 'navHistory'
  | 'navSaved'
  | 'navFormulas'
  | 'backendOnline'
  | 'backendOffline'
  | 'heroTitle'
  | 'heroSubtitle'
  | 'grade12OnlyNotice'
  | 'scanTitle'
  | 'scanSubtitle'
  | 'tabCamera'
  | 'tabUpload'
  | 'startCamera'
  | 'stopCamera'
  | 'captureAndSolve'
  | 'cameraUnavailable'
  | 'dropPhotoTitle'
  | 'dropPhotoSubtitle'
  | 'chooseImage'
  | 'changeImage'
  | 'scanningImage'
  | 'detectedExpression'
  | 'confidenceLabel'
  | 'editBeforeSolve'
  | 'solveDetected'
  | 'samplePhotosTitle'
  | 'samplePhotosHint'
  | 'keyboardTitle'
  | 'keyboardSubtitle'
  | 'expressionPlaceholder'
  | 'solveButton'
  | 'clearButton'
  | 'backspaceButton'
  | 'quickExamples'
  | 'keypadLimitFunc'
  | 'keypadCalcDiff'
  | 'keypadComplexProbGeo'
  | 'khmerNumerals'
  | 'solutionHeader'
  | 'finalAnswer'
  | 'stepsTitle'
  | 'expandAll'
  | 'collapseAll'
  | 'stepPrefix'
  | 'copyAnswer'
  | 'copied'
  | 'bookmark'
  | 'bookmarked'
  | 'graphTitle'
  | 'rootsLabel'
  | 'yInterceptLabel'
  | 'emptySolutionTitle'
  | 'emptySolutionBody'
  | 'historyTitle'
  | 'historySubtitle'
  | 'savedTitle'
  | 'savedSubtitle'
  | 'searchPlaceholder'
  | 'allTopics'
  | 'openSolution'
  | 'delete'
  | 'confirmDelete'
  | 'cancel'
  | 'noHistoryTitle'
  | 'noHistoryBody'
  | 'noSavedTitle'
  | 'noSavedBody'
  | 'totalSolved'
  | 'savedCount'
  | 'cameraScans'
  | 'solveErrorTitle'
  | 'grade12ScopeErrorTitle'
  | 'grade12ScopeErrorBody'
  | 'tryKeyboardCta'
  | 'tryScanCta'
  | 'stepsCountLabel';

const DICTIONARY: Record<TranslationKey, { km: string; en: string }> = {
  appTitle: { km: 'Khmer PhotoMath', en: 'Khmer PhotoMath' },
  appSubtitle: {
    km: 'គណិតវិទ្យាថ្នាក់ទី១២ (បាក់ឌុប)',
    en: 'Grade 12 Math Solver (BacII)',
  },
  grade12Badge: {
    km: 'ថ្នាក់ទី១២ ប៉ុណ្ណោះ',
    en: 'Grade 12 Only',
  },
  navMath: { km: 'គណិតវិទ្យា', en: 'Math' },
  navScan: { km: 'ស្កេនរូបភាព', en: 'Scan & Upload' },
  navKeyboard: { km: 'ក្តារចុចគណិត', en: 'Math Keyboard' },
  navPhysics: { km: 'រូបវិទ្យា', en: 'Physics' },
  navHistory: { km: 'ប្រវត្តិ', en: 'History' },
  navSaved: { km: 'បានរក្សាទុក', en: 'Saved' },
  navFormulas: { km: 'រូបមន្ត', en: 'Formulas' },
  backendOnline: { km: 'ភ្ជាប់ PostgreSQL រួចរាល់', en: 'PostgreSQL Connected' },
  backendOffline: { km: 'របៀបសាកល្បង (ក្នុងម៉ាស៊ីន)', en: 'Local Demo Mode' },
  heroTitle: {
    km: 'ដោះស្រាយលំហាត់គណិតវិទ្យាថ្នាក់ទី១២ តាមជំហានច្បាស់លាស់',
    en: 'Step-by-Step Solver Exclusively for Grade 12 Math Lessons',
  },
  heroSubtitle: {
    km: 'គាំទ្រតែមេរៀនថ្នាក់ទី១២ ទាំង ៧ ជំពូក៖ លីមីត • ប្រូបាប៊ីលីតេ • ចំនួនកុំផ្លិច • អាំងតេក្រាល • សមីការឌីផេរ៉ង់ស្យែល • អនុគមន៍ • ធរណីមាត្រ',
    en: 'Exclusively covers all 7 Grade 12 chapters: Limits • Probability • Complex Numbers • Integrals • Differential Equations • Functions • Geometry',
  },
  grade12OnlyNotice: {
    km: 'មេរៀនថ្នាក់ទី១២ ទាំង ៧ ជំពូក',
    en: '7 Grade 12 Chapters Only',
  },
  scanTitle: { km: 'ស្កេនកាមេរ៉ា ឬ ផ្ទុករូបភាពលំហាត់ថ្នាក់ទី១២', en: 'Grade 12 Camera Scan & Upload' },
  scanSubtitle: {
    km: 'ថតរូប ឬ ផ្ទុករូបភាពលំហាត់គណិតវិទ្យាថ្នាក់ទី១២ ដើម្បីឱ្យ AI វិភាគ និងដោះស្រាយតាមជំហាន',
    en: 'Capture from camera or upload a Grade 12 math photo for step-by-step AI solving',
  },
  tabCamera: { km: 'កាមេរ៉ាផ្ទាល់', en: 'Live Camera' },
  tabUpload: { km: 'ផ្ទុករូបភាព', en: 'Upload Photo' },
  startCamera: { km: 'បើកកាមេរ៉ា', en: 'Open Camera' },
  stopCamera: { km: 'បិទកាមេរ៉ា', en: 'Stop Camera' },
  captureAndSolve: { km: 'ចាប់រូបភាព និងដោះស្រាយ', en: 'Capture & Scan' },
  cameraUnavailable: {
    km: 'មិនអាចប្រើកាមេរ៉ាបានទេនៅលើឧបករណ៍នេះ។ សូមប្រើការផ្ទុករូបភាពជំនួសវិញ។',
    en: 'Camera access is unavailable on this device. Please use Upload Photo instead.',
  },
  dropPhotoTitle: {
    km: 'អូសរូបភាពលំហាត់ថ្នាក់ទី១២ ដាក់ទីនេះ ឬ ចុចជ្រើសឯកសារ',
    en: 'Drop a Grade 12 math photo here or click to browse',
  },
  dropPhotoSubtitle: {
    km: 'គាំទ្រ PNG, JPG, WEBP • ពិនិត្យកន្សោមដែលបានស្កេនមុនដោះស្រាយ',
    en: 'Supports PNG, JPG, WEBP • Verify the detected Grade 12 equation before solving',
  },
  chooseImage: { km: 'ជ្រើសរូបភាព', en: 'Choose Image' },
  changeImage: { km: 'ប្តូររូបភាព', en: 'Replace Image' },
  scanningImage: { km: 'កំពុងវិភាគលំហាត់ថ្នាក់ទី១២ ពីរូបភាព...', en: 'Analyzing Grade 12 math problem...' },
  detectedExpression: { km: 'កន្សោមដែលបានរកឃើញ', en: 'Detected Expression' },
  confidenceLabel: { km: 'ភាពច្បាស់ OCR', en: 'OCR Confidence' },
  editBeforeSolve: {
    km: 'ពិនិត្យ ឬ កែសម្រួលលំហាត់ថ្នាក់ទី១២ ខាងក្រោម រួចចុចដោះស្រាយ',
    en: 'Verify or adjust the scanned Grade 12 problem below, then solve',
  },
  solveDetected: { km: 'ដោះស្រាយឥឡូវនេះ', en: 'Solve Problem' },
  samplePhotosTitle: { km: 'លំហាត់គំរូថ្នាក់ទី១២ ទាំង ៧ មេរៀន', en: 'Grade 12 Sample Photos (All 7 Chapters)' },
  samplePhotosHint: {
    km: 'ចុចលើមេរៀនណាមួយដើម្បីស្កេន និងមើលជំហានដោះស្រាយលម្អិត',
    en: 'Click any Grade 12 chapter card to simulate scanning and inspect full steps',
  },
  keyboardTitle: { km: 'ក្តារចុចគណិតវិទ្យាថ្នាក់ទី១២', en: 'Grade 12 Math Keyboard' },
  keyboardSubtitle: {
    km: 'ដោះស្រាយតែ៖ លីមីត, ប្រូបាប៊ីលីតេ, កុំផ្លិច, អាំងតេក្រាល, ឌីផេរ៉ង់ស្យែល, អនុគមន៍ និងធរណីមាត្រ',
    en: 'Only solves: Limits, Probability, Complex Numbers, Integrals, Differential Equations, Functions & Geometry',
  },
  expressionPlaceholder: {
    km: 'ឧ. lim(x->2)(x^2-4)/(x-2), int[0,2](3x^2)dx, y\'\'-5y\'+6y=0',
    en: 'e.g., lim(x->2)(x^2-4)/(x-2), int[0,2](3x^2)dx, y\'\'-5y\'+6y=0',
  },
  solveButton: { km: 'ដោះស្រាយលំហាត់ថ្នាក់ទី១២', en: 'Solve Grade 12 Problem' },
  clearButton: { km: 'សម្អាត', en: 'Clear' },
  backspaceButton: { km: 'លុប', en: 'Delete' },
  quickExamples: { km: 'ឧទាហរណ៍រហ័សតាមមេរៀនថ្នាក់ទី១២ ទាំង ៧', en: 'Quick Examples by Grade 12 Chapter' },
  keypadLimitFunc: { km: 'លីមីត & អនុគមន៍', en: 'Limits & Functions' },
  keypadCalcDiff: { km: 'អាំងតេក្រាល & ឌីផេរ៉ង់ស្យែល', en: 'Integrals & Diff Eq' },
  keypadComplexProbGeo: { km: 'កុំផ្លិច • ប្រូបាប • ធរណីមាត្រ', en: 'Complex • Prob • Geo' },
  khmerNumerals: { km: 'លេខខ្មែរ ០-៩', en: 'Khmer ០-៩' },
  solutionHeader: { km: 'ដំណោះស្រាយមេរៀនថ្នាក់ទី១២', en: 'Grade 12 Step-by-Step Solution' },
  finalAnswer: { km: 'ចម្លើយចុងក្រោយ', en: 'Final Answer' },
  stepsTitle: { km: 'ជំហានដោះស្រាយ', en: 'Solving Steps' },
  expandAll: { km: 'ពង្រីកទាំងអស់', en: 'Expand All' },
  collapseAll: { km: 'បង្រួមទាំងអស់', en: 'Collapse All' },
  stepPrefix: { km: 'ជំហានទី', en: 'Step' },
  copyAnswer: { km: 'ចម្លង', en: 'Copy' },
  copied: { km: 'បានចម្លង!', en: 'Copied!' },
  bookmark: { km: 'រក្សាទុក', en: 'Save' },
  bookmarked: { km: 'បានរក្សាទុក', en: 'Saved' },
  graphTitle: { km: 'ក្រាហ្វអនុគមន៍', en: 'Function Graph Preview' },
  rootsLabel: { km: 'ឫស (x-intercepts)', en: 'Roots (x-intercepts)' },
  yInterceptLabel: { km: 'ចំណុចកាត់អ័ក្ស y', en: 'y-intercept' },
  emptySolutionTitle: {
    km: 'រួចរាល់សម្រាប់ដោះស្រាយលំហាត់ថ្នាក់ទី១២',
    en: 'Ready to solve Grade 12 math problems',
  },
  emptySolutionBody: {
    km: 'ជ្រើសកាតគំរូ ឬ វាយលំហាត់ក្នុងជំពូកទាំង ៧ (លីមីត, ប្រូបាប៊ីលីតេ, កុំផ្លិច, អាំងតេក្រាល, ឌីផេរ៉ង់ស្យែល, អនុគមន៍, ធរណីមាត្រ)។',
    en: 'Select a sample card or enter a problem from the 7 Grade 12 chapters (Limits, Probability, Complex, Integrals, Differential Equations, Functions, Geometry).',
  },
  historyTitle: { km: 'ប្រវត្តិលំហាត់ថ្នាក់ទី១២', en: 'Grade 12 Math History' },
  historySubtitle: {
    km: 'រក្សាទុកស្វ័យប្រវត្តិក្នុង PostgreSQL តាមជំពូកមេរៀនថ្នាក់ទី១២',
    en: 'Automatically persisted in PostgreSQL organized by Grade 12 chapters',
  },
  savedTitle: { km: 'លំហាត់ថ្នាក់ទី១២ ដែលបានរក្សាទុក', en: 'Saved Grade 12 Bookmarks' },
  savedSubtitle: {
    km: 'បញ្ជីលំហាត់សំខាន់ៗសម្រាប់ត្រៀមប្រឡងបាក់ឌុប (ថ្នាក់ទី១២)',
    en: 'Starred exercises pinned for Grade 12 BacII exam revision',
  },
  searchPlaceholder: { km: 'ស្វែងរកសមីការ ឬ ចម្លើយ...', en: 'Search equations or answers...' },
  allTopics: { km: 'គ្រប់មេរៀនទាំង ៧', en: 'All 7 Chapters' },
  openSolution: { km: 'មើលជំហាន', en: 'View Steps' },
  delete: { km: 'លុប', en: 'Delete' },
  confirmDelete: { km: 'បញ្ជាក់លុប', en: 'Confirm' },
  cancel: { km: 'បោះបង់', en: 'Cancel' },
  noHistoryTitle: { km: 'មិនទាន់មានប្រវត្តិលំហាត់ទេ', en: 'No matching Grade 12 history yet' },
  noHistoryBody: {
    km: 'សាកល្បងស្កេន ឬ វាយលំហាត់ថ្នាក់ទី១២ ដំបូងរបស់អ្នក។',
    en: 'Scan or type your first Grade 12 problem to start saving history.',
  },
  noSavedTitle: { km: 'មិនទាន់មានលំហាត់រក្សាទុកទេ', en: 'No saved bookmarks yet' },
  noSavedBody: {
    km: 'ចុចប៊ូតុងរក្សាទុកលើដំណោះស្រាយណាមួយ ដើម្បីងាយស្រួលរំលឹកមុនប្រឡង។',
    en: 'Star any Grade 12 solution to pin it here for BacII exam study.',
  },
  totalSolved: { km: 'លំហាត់សរុប', en: 'Total Solved' },
  savedCount: { km: 'បានរក្សាទុក', en: 'Bookmarked' },
  cameraScans: { km: 'ស្កេនរូបភាព', en: 'Photo Scans' },
  solveErrorTitle: { km: 'មិនអាចដោះស្រាយបានទេ', en: 'Unable to solve expression' },
  grade12ScopeErrorTitle: {
    km: 'ក្រៅកម្មវិធីសិក្សាថ្នាក់ទី១២',
    en: 'Outside Grade 12 Curriculum Scope',
  },
  grade12ScopeErrorBody: {
    km: 'កម្មវិធីនេះដោះស្រាយតែមេរៀនថ្នាក់ទី១២ ប៉ុណ្ណោះ៖ លីមីត (lim), ប្រូបាប៊ីលីតេ (C, A, !, P), ចំនួនកុំផ្លិច (i, z), អាំងតេក្រាល (int), សមីការឌីផេរ៉ង់ស្យែល (y\', y\'\'), អនុគមន៍ (f(x), d/dx) និងធរណីមាត្រ (dist, dot, cross, plane, កោនិក)។',
    en: 'This solver only supports the 7 Grade 12 lessons: Limits (lim), Probability (C, A, !, P), Complex Numbers (i, z), Integrals (int), Differential Equations (y\', y\'\'), Functions (f(x), d/dx), and Geometry (dist, dot, cross, plane, conics).',
  },
  tryKeyboardCta: { km: 'បើកក្តារចុចថ្នាក់ទី១២', en: 'Open Grade 12 Keyboard' },
  tryScanCta: { km: 'ស្កេនលំហាត់ថ្នាក់ទី១២', en: 'Open Scanner' },
  stepsCountLabel: { km: 'ជំហាន', en: 'steps' },
};

const TOPIC_LABELS: Record<MathTopic, { km: string; en: string }> = {
  LIMIT: { km: 'លីមីត', en: 'Limits' },
  PROBABILITY: { km: 'ប្រូបាប៊ីលីតេ', en: 'Probability' },
  COMPLEX: { km: 'ចំនួនកុំផ្លិច', en: 'Complex Numbers' },
  INTEGRAL: { km: 'អាំងតេក្រាល', en: 'Integrals' },
  DIFFERENTIAL_EQUATION: { km: 'សមីការឌីផេរ៉ង់ស្យែល', en: 'Differential Eq' },
  FUNCTION: { km: 'អនុគមន៍', en: 'Functions' },
  GEOMETRY: { km: 'ធរណីមាត្រ', en: 'Geometry' },
};

const SOURCE_LABELS: Record<InputSource, { km: string; en: string }> = {
  CAMERA: { km: 'កាមេរ៉ា', en: 'Camera' },
  UPLOAD: { km: 'រូបភាព', en: 'Upload' },
  KEYBOARD: { km: 'ក្តារចុច', en: 'Keyboard' },
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly lang = signal<AppLanguage>(this.loadInitialLang());
  readonly numeralMode = signal<NumeralMode>('arabic');

  setLang(lang: AppLanguage): void {
    this.lang.set(lang);
    try {
      localStorage.setItem('kpm_lang', lang);
    } catch {
      // Ignore storage errors
    }
  }

  toggleLang(): void {
    this.setLang(this.lang() === 'km' ? 'en' : 'km');
  }

  toggleNumerals(): void {
    this.numeralMode.set(this.numeralMode() === 'arabic' ? 'khmer' : 'arabic');
  }

  t(key: TranslationKey): string {
    return DICTIONARY[key][this.lang()];
  }

  topicLabel(topic: MathTopic): string {
    return TOPIC_LABELS[topic][this.lang()];
  }

  sourceLabel(source: InputSource): string {
    return SOURCE_LABELS[source][this.lang()];
  }

  formatDigits(value: string | number): string {
    const str = String(value);
    if (this.numeralMode() !== 'khmer') {
      return str;
    }
    return str.replace(/[0-9]/g, (d) => KHMER_DIGITS[Number(d)]);
  }

  private loadInitialLang(): AppLanguage {
    try {
      const saved = localStorage.getItem('kpm_lang');
      if (saved === 'en' || saved === 'km') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'km';
  }
}
