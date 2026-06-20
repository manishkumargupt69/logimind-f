import { Routes } from '@angular/router';

export const EXECUTION_ROUTES: Routes = [
    {
        path: 'trip-execution',
        data: { breadcrumb: 'Trip Execution' },
        loadComponent: () => import('./trip-execution/trip-execution.component').then(m => m.TripExecutionComponent)
    },
    {
        path: 'non-transport-job-execution',
        data: { breadcrumb: 'Non Transport Job Execution' },
        loadComponent: () => import('./non-transport-job-execution/non-transport-job-execution.component').then(m => m.NonTransportJobExecutionComponent)
    }
];
