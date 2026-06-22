import { Routes } from '@angular/router';

export const MASTER_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./master.component').then((m) => m.MasterComponent),
    children: [
      {
        path: 'geo-location',
        data: { breadcrumb: 'Geo Location' },
        loadChildren: () => import('./geo-location/geo-location.routes').then(m => m.GEO_LOCATION_ROUTES)
      },
      {
        path: 'oda',
        data: { breadcrumb: 'ODA' },
        loadChildren: () => import('./oda/oda.routes').then(c => c.ODA_ROUTES)
      },
      {
        path: 'config',
        data: { breadcrumb: 'Config' },
        loadChildren: () => import('./config/config.routes').then(c => c.CONFIG_ROUTES)
      },
      {
        path: 'network',
        data: { breadcrumb: 'Network' },
        loadChildren: () => import('./network/network.routes').then(n => n.NETWORK_ROUTES)
      },
      {
        path: 'item',
        data: { breadcrumb: 'Item' },
        loadChildren: () => import('./item/item.routes').then(i => i.ITEM_ROUTES)
      },
      {
        path: 'process',
        data: { breadcrumb: 'Process' },
        loadChildren: () => import('./process/process.routes').then(p => p.PROCESS_ROUTES)
      },
      {
        path: 'document',
        data: { breadcrumb: 'Document' },
        loadChildren: () => import('./document/document.route').then(d => d.DOCUMENT_ROUTES)
      },
      {
        path: 'formula-master',
        data: { breadcrumb: 'Formula Master' },
        loadChildren: () => import('./formula-master/formula-master.routes').then(f => f.FORMULA_MASTER_ROUTES)
      },
      {
        path: '',
        redirectTo: '/dashboards',
        pathMatch: 'full'
      },
      {
        path: 'skill',
        data: { breadcrumb: 'SKILL' },
        loadChildren: () => import('./config/skill/skill.routes').then((c) => c.SKILL_ROUTES)
      }
    ]
  }
];


