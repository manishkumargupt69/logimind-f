import { Routes } from "@angular/router";
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const GHU_ROUTES: Routes = [
    {
        path: 'ghu',
        data: { breadcrumb: 'GHU Master' },
        loadComponent: () => import('./ghu/ghu.component').then((m) => m.GhuComponent)
    },
    {
        path: 'ghu/ghu-form',
        data: { breadcrumb: 'GHU Master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'cus-ghu-map',
        data: { breadcrumb: 'Cus-Ghu-Map' },
        loadComponent: () => import('./cus-ghumap/cus-ghumap.component').then((m) => m.CusGHUMapComponent)
    },
    {
        path: 'cus-ghu-map/cus-ghu-map-form',
        data: { breadcrumb: 'Cus-Ghu-Map Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    }
];
