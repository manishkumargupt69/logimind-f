import { Routes } from "@angular/router";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";

export const CLIENT_ROUTES: Routes = [
    {
        path: 'client',
        data: { breadcrumb: 'Client Master' },
        loadComponent: () => import('./client/client.component').then((m) => m.ClientComponent)
    },
    {
        path: 'roleComponentMap',
        data: { breadcrumb: 'Role menu Mapping Form' },
        loadComponent: () => import('./role-component-map/role-component-map.component').then((m) => m.RoleComponentMapComponent)
    },
    {
        path: 'client/client-form',
        data: { breadcrumb: 'Client Master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    }
];
