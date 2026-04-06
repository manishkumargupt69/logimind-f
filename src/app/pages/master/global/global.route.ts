import { Routes } from "@angular/router";

export const GLOBAL_ROUTES: Routes = [
    {
        path: 'uom',
        data: { breadcrumb: 'UOM' },
        loadComponent: () => import('./uom/uom.component').then((m) => m.UomComponent)
    },
    {
        path: 'uom/uom-form',
        data: { breadcrumb: 'UOM Form' },
        loadComponent: () => import('./uom/uom-form/uom-form.component').then((m) => m.UomFormComponent)
    }
];
