import { Routes } from "@angular/router";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";

export const ODA_ROUTES: Routes = [
    {
        path: 'oda',
        data: { breadcrumb: 'ODA' },
        loadComponent: () => import('./oda.component').then((m) => m.OdaComponent)
    },
    {
        path: 'oda/oda-form',
        data: { breadcrumb: 'ODA Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    }
];
