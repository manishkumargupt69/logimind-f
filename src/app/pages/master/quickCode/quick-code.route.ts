import { Routes } from "@angular/router";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";

export const QUICK_ROUTES: Routes = [
    {
        path: 'quick-code',
        data: { breadcrumb: 'Quick Code' },
        loadComponent: () => import('./quick-code/quick-code.component').then((m) => m.QuickCodeComponent)
    },
    {
        path: 'quick-code/quick-code-form',
        data: { breadcrumb: 'Quick-code Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'table-setting-form',
        data: { breadcrumb: 'Table Settings' },
        loadComponent: () => import('./table-setting-form/table-setting-form.component').then((m) => m.TableSettingFormComponent)
    }
];
