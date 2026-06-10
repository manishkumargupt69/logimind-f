import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const MAINTENANCE_WORK_ITEM_ROUTES: Routes = [
    {
        path: '',
        data: { breadcrumb: 'work item & skills mapping' },
        loadComponent: () => import('./maintenace-work-item.component').then((m) => m.MaintenaceWorkItemComponent)
    },
    {
        path: 'work-item-skill-mapping-form',
        data: { breadcrumb: 'form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    }
];
