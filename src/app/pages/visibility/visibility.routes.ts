import { Routes } from '@angular/router';

export const VISIBILITY_ROUTES: Routes = [
  {
    path: 'cn-tracking',
    loadComponent: () =>
      import('./cn-tracking/cn-tracking.component').then(
        (m) => m.CnTrackingComponent
      ),
  },
];
