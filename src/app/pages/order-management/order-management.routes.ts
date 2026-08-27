import { Routes } from '@angular/router';

export const ORDER_MANAGEMENT_ROUTES: Routes = [
    {
        path: '',
        children: [
              {
                path: 'deps',
                data: { breadcrumb: 'Deps' },
                loadComponent: () => import('./deps/deps.component').then(m => m.DepsComponent)
              }
        ]
    }]