import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  {
    path: 'branch',
    data: { breadcrumb: 'Branch' },
    loadComponent: () => import('./branch/branch.component').then(m => m.BranchComponent)
  },
  {
    path: 'company',
    data: { breadcrumb: 'Company' },
    loadComponent: () => import('./company/company.component').then(m => m.CompanyComponent)
  },
  {
    path: 'user',
    data: { breadcrumb: 'User' },
    loadComponent: () => import('./user/user.component').then(m => m.UserComponent)
  }
];
