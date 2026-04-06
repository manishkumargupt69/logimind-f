import { Routes } from "@angular/router";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";

export const API_ROUTES: Routes = [
    {
        path: 'api-module',
        data: { breadcrumb: 'API Module' },
        loadComponent: () => import('./api-list-form/api-list-form.component').then((m) => m.ApiListFormComponent)
    },
    {
        path: 'api-module/form',
        data: { breadcrumb: 'API Module Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'api-execution',
        data: { breadcrumb: 'API Execution Log' },
        loadComponent: () => import('./log-execution/log-execution.component').then((m) => m.LogExecutionComponent)
    }
];
