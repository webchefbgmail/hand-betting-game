import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/landing/landing').then((m) => m.Landing),
  },
  {
    path: 'game',
    loadComponent: () => import('./features/game/game').then((m) => m.Game),
  },
  { path: '**', redirectTo: '' },
];
