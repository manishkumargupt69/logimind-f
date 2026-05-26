import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const MAINTENANCE_WORK_ITEM_ROUTES: Routes = [
    {
        path: '',
        data: { breadcrumb: 'Maintenance Work Item' },
        loadComponent: () => import('./maintenace-work-item.component').then((m) => m.MaintenaceWorkItemComponent)
    },
    {
        path: 'maintenance-work-item-form',
        data: { breadcrumb: 'Maintenance Work Item Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    }
];
