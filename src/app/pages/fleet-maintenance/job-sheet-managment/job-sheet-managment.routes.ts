import { Routes } from "@angular/router";
export const JOB_SHEET_MANAGMENT_ROUTES: Routes = [
    {
        path: '',
        data: { breadcrumb: 'Job Sheet Managment' },
        loadComponent: () => import('./job-sheet-managment.component').then((m) => m.JobSheetManagmentComponent)
    },
    {
        path: 'job-sheet-form',
        data: { breadcrumb: 'Job Sheet Managment Form' },
        loadComponent: () => import('./job-sheet-form/job-sheet-form.component').then((m) => m.JobSheetFormComponent),
    },
    {
        path: 'assign-mechanic',
        data: { breadcrumb: 'Assign Mechanic' },
        loadComponent: () => import('./assign-mechanic/assign-mechanic.component').then((m) => m.AssignMechanicComponent),
    }
];
