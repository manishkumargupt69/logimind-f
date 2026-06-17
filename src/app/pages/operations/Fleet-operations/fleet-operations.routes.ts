import { Routes } from '@angular/router';

export const FLEET_OPERATIONS_ROUTES: Routes = [
  {
    path: 'trip-advance-request/form',
    loadComponent: () => import('./Trip-Advance-Request/trip-advance-request-form.component').then(c => c.TripAdvanceRequestFormComponent)
  },
  {
    path: 'trip-advance-request/disburse-advance-request',
    loadComponent: () => import('./Trip-Advance-Request/disburse-advance-request-list.component').then(c => c.DisburseAdvanceRequestListComponent)
  },
  {
    path: 'trip-advance-request/disperse-advance-request',
    loadComponent: () => import('./Trip-Advance-Request/disburse-advance-request-list.component').then(c => c.DisburseAdvanceRequestListComponent)
  },
  {
    path: 'trip-advance-request/disburse-view',
    loadComponent: () => import('./Trip-Advance-Request/disburse-advance-request-view.component').then(c => c.DisburseAdvanceRequestViewComponent)
  },
  {
    path: 'trip-advance-request/disperse-view',
    loadComponent: () => import('./Trip-Advance-Request/disburse-advance-request-view.component').then(c => c.DisburseAdvanceRequestViewComponent)
  },
  {
    path: 'trip-advance-request',
    loadComponent: () => import('./Trip-Advance-Request/trip-advance-request-list.component').then(c => c.TripAdvanceRequestListComponent),
    pathMatch: 'full'
  },
  {
    path: 'material-against-jobsheet',
    loadChildren: () => import('./material-against-jobsheet/material-against-jobsheet.routes').then(r => r.MATERIAL_AGAINST_JOBSHEET_ROUTES)
  }
];
