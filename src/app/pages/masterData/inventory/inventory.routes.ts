import { FormAccessGuard } from '@/shared/guards/form-access.guard';
import { Routes } from '@angular/router';

export const INVENTORY_ROUTES: Routes = [
  {
    path: 'ghu',
    data: { breadcrumb: 'GHU' },
    loadComponent: () => import('./ghu/ghu.component').then(m => m.GhuComponent)
  },
  {
    path: 'ghu/ghu-form',
    data: { breadcrumb: 'GHU Master Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'item',
    data: { breadcrumb: 'Item' },
    loadComponent: () => import('./item/item.component').then(m => m.ItemComponent)
  },
  {
    path: 'item-group',
    data: { breadcrumb: 'Item Group/Sub Group' },
    loadComponent: () => import('./item-group/item-group.component').then((m) => m.ItemGroupComponent)
  },
  {
    path: 'item-group/item-group-form',
    data: { breadcrumb: 'Item Group/Sub Group Form' },
    loadComponent: () => import('./item-group/item-group-form/item-group-form.component').then((m) => m.ItemGroupFormComponent)
  },
  {
    path: 'item-sub-group/item-sub-group-form',
    data: { breadcrumb: 'Item Group/Sub Group Form' },
    loadComponent: () => import('./item-group/item-sub-group-form/item-sub-group-form.component').then((m) => m.ItemSubGroupFormComponent)
  },
  {
    path: 'oem',
    data: { breadcrumb: 'OEM' },
    loadComponent: () => import('./oem/oem.component').then(m => m.OemComponent)
  },
  {
    path: 'store',
    data: { breadcrumb: 'Store Master' },
    loadComponent: () => import('./store/store.component').then(m => m.StoreComponent)
  },
  {
    path: 'store/store-form',
    data: { breadcrumb: 'Store Master Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  }
];
