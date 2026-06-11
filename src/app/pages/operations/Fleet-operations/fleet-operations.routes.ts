import { Routes } from '@angular/router';

export const FLEET_OPERATIONS_ROUTES: Routes = [
  {
    path: 'trip-advance-request',
    data: {breadcrumb: 'Trip Advance Request'},
    loadComponent: () => import('./Trip-Advance-Request/trip-advance-request-list.component').then(c => c.TripAdvanceRequestListComponent)
  },
  {
    path: 'trip-advance-request/form',
    data: {breadcrumb: 'Trip Advance Request Form'},
    loadComponent: () => import('./Trip-Advance-Request/trip-advance-request-form.component').then(c => c.TripAdvanceRequestFormComponent)
  }
];
