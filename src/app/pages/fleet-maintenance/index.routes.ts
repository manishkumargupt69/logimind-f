import { Routes } from '@angular/router';

export const FLEET_MAINTENANCE_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () => import('./fleet-maintenance.component').then((m) => m.FleetMaintenanceComponent),
        children: [
            {
                path: 'orm',
                data: { breadcrumb: 'ORM' },
                loadChildren: () => import('./orm/orm.routes').then(m => m.ORM_ROUTES)
            }
        ]
    }
];
