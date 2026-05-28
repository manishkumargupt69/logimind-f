import { Routes } from "@angular/router";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";

export const ORM_ROUTES: Routes = [
    {
        path: '',
        data: { breadcrumb: 'ORM' },
        loadComponent: () => import('./orm.component').then((m) => m.OrmComponent)
    },
    {
        path: 'orm-form',
        data: { breadcrumb: 'ORM Form' },
        // canActivate: [FormAccessGuard],
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        // canActivate: [FormAccessGuard]
    }
    // {
    //     path: 'orm-form',
    //     data: { breadcrumb: 'ORM Form' },
    //     // canActivate: [FormAccessGuard],
    //     loadComponent: () => import('./orm-form/orm-form.component').then((m) => m.OrmFormComponent)
    // }
    // {
    //     path: 'orm-form',
    //     data: { breadcrumb: 'ORM Form' },
    //     // canActivate: [FormAccessGuard],
    //     loadComponent: () => import('./orm-form/orm-form.component').then((m) => m.OrmFormComponent)
    // }
];
