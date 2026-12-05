import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'math' },
  {
    path: 'math',
    loadComponent: () =>
      import('./pages/math-page.component').then((m) => m.MathPageComponent),
  },
  { path: 'scan', pathMatch: 'full', redirectTo: 'math' },
  {
    path: 'keyboard',
    loadComponent: () =>
      import('./pages/keyboard-page.component').then((m) => m.KeyboardPageComponent),
  },
  {
    path: 'physics',
    loadComponent: () =>
      import('./pages/physics-page.component').then((m) => m.PhysicsPageComponent),
  },
  {
    path: 'history',
    loadComponent: () =>
      import('./pages/history-page.component').then((m) => m.HistoryPageComponent),
  },
  {
    path: 'saved',
    loadComponent: () =>
      import('./pages/saved-page.component').then((m) => m.SavedPageComponent),
  },
  {
    path: 'formulas',
    loadComponent: () =>
      import('./pages/formulas-page.component').then((m) => m.FormulasPageComponent),
  },
  { path: '**', redirectTo: 'math' },
];
