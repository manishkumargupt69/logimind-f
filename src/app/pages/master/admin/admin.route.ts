import { Routes } from "@angular/router";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";

export const ADMIN_ROUTES: Routes = [
    {
        path: 'vehicle-mapping',
        data: { breadcrumb: 'Customer-Vendor Vehicle Type' },
        loadComponent: () => import('./vehicle-mapping/vehicle-mapping.component').then((m) => m.VehicleMappingComponent)
    },
    {
        path: 'vehicle-mapping/vehicle-mapping-form',
        data: { breadcrumb: 'Customer-Vendor Vehicle Type Form' },
        canActivate: [FormAccessGuard],
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent)
    }
];
