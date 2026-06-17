import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const GLOBAL_ROUTES: Routes = [
  {
    path: 'client',
    data: { breadcrumb: 'Client Master' },
    loadComponent: () => import('./client/client.component').then((m) => m.ClientComponent)
  },
  {
    path: 'client/client-form',
    data: { breadcrumb: 'Client Master Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'general-code',
    data: { breadcrumb: 'General Code' },
    loadComponent: () => import('./general-code/general-code.component').then(m => m.GeneralCodeComponent)
  },
  {
    path: 'menu',
    data: { breadcrumb: 'Menu' },
    loadComponent: () => import('./menu/menu.component').then(m => m.MenuComponent)
  },
  {
    path: 'menu-permission',
    data: { breadcrumb: 'Menu Permission' },
    loadComponent: () => import('./menu-permission/menu-permission.component').then(m => m.MenuPermissionComponent)
  },
  {
    path: 'role',
    data: { breadcrumb: 'Role' },
    loadComponent: () => import('./role/role.component').then(m => m.RoleComponent)
  },
  {
    path: 'role-menu-mapping',
    data: { breadcrumb: 'Role Menu Mapping' },
    loadComponent: () => import('./role-menu-mapping/role-menu-mapping.component').then(m => m.RoleMenuMappingComponent)
  }
];
