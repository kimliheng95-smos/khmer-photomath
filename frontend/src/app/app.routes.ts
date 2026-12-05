import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'scan' },
  {
    path: 'scan',
    loadComponent: () =>
      import('./pages/scan-page.component').then((m) => m.ScanPageComponent),
  },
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
  { path: '**', redirectTo: 'scan' },
];
