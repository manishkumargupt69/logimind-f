import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const MECHANIC_ROUTES: Routes = [
    {
        path: '',
        data: { breadcrumb: 'MECHANIC' },
        loadComponent: () => import('./mechanic.component').then((m) => m.MechanicComponent)
    },
    {
        path: 'mechanic-form',
        data: { breadcrumb: 'Mechanic Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    }
];
