import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const CREDIT_CONTROL_ROUTES: Routes = [
  {
    path: 'customer',
    data: { breadcrumb: 'Customer Master' },
    loadComponent: () => import('./customer/customer.component').then(m => m.CustomerComponent)
  },
  {
    path: 'customer/customer-form',
    data: { breadcrumb: 'Customer Master Form' },
    loadComponent: () => import('@/shared/master-form.component').then(m => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  }
];
