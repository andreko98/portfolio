import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./week-view/week-view').then((m) => m.WeekView) },
  {
    path: 'nova',
    loadComponent: () => import('./new-booking/new-booking').then((m) => m.NewBooking),
  },
  {
    path: 'reservas',
    loadComponent: () => import('./mine-view/mine-view').then((m) => m.MineView),
  },
  {
    path: 'relatorio',
    loadComponent: () => import('./report-view/report-view').then((m) => m.ReportView),
  },
  { path: '**', redirectTo: '' },
];
