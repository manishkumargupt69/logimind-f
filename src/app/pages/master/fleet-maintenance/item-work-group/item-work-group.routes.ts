import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const ITEM_WORK_GROUP: Routes = [
    {
        path: '',
        data: { breadcrumb: 'Item Work Group' },
        loadComponent: () => import('./item-work-group.component').then((m) => m.ItemWorkGroupComponent)
    },
    {
        path: 'item-work-group-form',
        data: { breadcrumb: 'Item Work Group Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        // canActivate: [FormAccessGuard]
    },
    {
        path: 'sub-item-work-group-form',
        data: { breadcrumb: 'Sub Item Work Group Form' },
        loadComponent: () => import('./sub-item-work-group-form/sub-item-work-group-form.component').then((m) => m.SubItemWorkGroupFormComponent)
    }
];
