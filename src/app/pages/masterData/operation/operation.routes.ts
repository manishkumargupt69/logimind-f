import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';
import { AccessControlGuard } from '@/shared/guards/access-control.guard';

export const OPERATION_ROUTES: Routes = [
    {
        path: 'instruction',
        data: { breadcrumb: 'Instructions' },
        loadComponent: () => import('./instruction/instruction.component').then((m) => m.InstructionComponent)
    },
    {
        path: 'instruction/instruction-form',
        data: { breadcrumb: 'Instructions Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'ship-point',
        data: { breadcrumb: 'Ship Point' },
        loadComponent: () => import('./ship-point/ship-point.component').then((m) => m.ShipPointComponent),
        // canActivate: [AccessControlGuard]
    },
    {
        path: 'ship-point/ship-point-form',
        data: { breadcrumb: 'Ship Point Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    }
];
