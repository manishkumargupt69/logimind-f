import { Routes } from '@angular/router';

export const FLEET_OPERATIONS_ROUTES: Routes = [
  {
    path: 'trip-advance-request',
    loadComponent: () => import('./Trip-Advance-Request/trip-advance-request-list.component').then(c => c.TripAdvanceRequestListComponent)
  },
  {
    path: 'trip-advance-request/form',
    loadComponent: () => import('./Trip-Advance-Request/trip-advance-request-form.component').then(c => c.TripAdvanceRequestFormComponent)
  }
];
