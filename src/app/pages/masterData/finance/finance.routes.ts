import { Routes } from '@angular/router';

export const FINANCE_ROUTES: Routes = [
  {
    path: 'account-group',
    data: { breadcrumb: 'Account Group' },
    loadComponent: () => import('./account-group/account-group.component').then(m => m.AccountGroupComponent)
  },
  {
    path: 'account-head',
    data: { breadcrumb: 'Account Head' },
    loadComponent: () => import('./account-head/account-head.component').then(m => m.AccountHeadComponent)
  },
  {
    path: 'account-ledger',
    data: { breadcrumb: 'Account Ledger' },
    loadComponent: () => import('./account-ledger/account-ledger.component').then(m => m.AccountLedgerComponent)
  },
  {
    path: 'account-ledger-config',
    data: { breadcrumb: 'Account Ledger Config' },
    loadComponent: () => import('./account-ledger-config/account-ledger-config.component').then(m => m.AccountLedgerConfigComponent)
  },
  {
    path: 'account-sub-group',
    data: { breadcrumb: 'Account Sub Group' },
    loadComponent: () => import('./account-sub-group/account-sub-group.component').then(m => m.AccountSubGroupComponent)
  }
];
