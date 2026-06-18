import { Routes } from '@angular/router';

export const MATERIAL_AGAINST_JOBSHEET_ROUTES: Routes = [
    {
        path: '',
        redirectTo: 'pending',
        pathMatch: 'full'
    },
    {
        path: 'pending',
        loadComponent: () => import('./material-issue-pending/material-against-jobsheet-pending.component').then(c => c.MaterialAgainstJobsheetComponent)
    },
    {
        path: 'complete',
        loadComponent: () => import('./material-issue-complete/material-against-jobsheet-complete.component').then(c => c.MaterialAgainstJobsheetComponent)
    }
    // {
    //     path: 'form',
    //     loadComponent: () => import('./material-against-jobsheet-form/material-against-jobsheet-form.component').then(c => c.MaterialAgainstJobsheetFormComponent)
    // }
];
