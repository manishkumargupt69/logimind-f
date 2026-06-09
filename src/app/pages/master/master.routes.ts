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
        path: 'client',
        data: { breadcrumb: 'Client' },
        loadChildren: () => import('./client/client.routes').then(c => c.CLIENT_ROUTES)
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
        path: 'org',
        data: { breadcrumb: 'Org' },
        loadChildren: () => import('./org/org.routes').then(o => o.ORG_ROUTES)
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
        path: 'party',
        data: { breadcrumb: 'Party' },
        loadChildren: () => import('./party/party.routes').then(p => p.PARTY_ROUTES)
      },
      {
        path: 'ghu',
        data: { breadcrumb: 'GHU' },
        loadChildren: () => import('./ghu/ghu.routes').then(g => g.GHU_ROUTES)
      },
      {
        path: 'quick-code',
        data: { breadcrumb: 'Quick Code' },
        loadChildren: () => import('./quickCode/quick-code.route').then(q => q.QUICK_ROUTES)
      },
      {
        path: 'finance',
        data: { breadcrumb: 'Finance' },
        loadChildren: () => import('./finance/finance.route').then(f => f.FINANCE_ROUTES)
      },
      {
        path: 'process',
        data: { breadcrumb: 'Process' },
        loadChildren: () => import('./process/process.routes').then(p => p.PROCESS_ROUTES)
      },
      {
        path: 'api',
        data: { breadcrumb: 'API' },
        loadChildren: () => import('./api/api.routes').then(p => p.API_ROUTES)
      },
      {
        path: 'document',
        data: { breadcrumb: 'Document' },
        loadChildren: () => import('./document/document.route').then(d => d.DOCUMENT_ROUTES)
      },
      {
        path: 'global',
        data: { breadcrumb: 'Global' },
        loadChildren: () => import('./global/global.route').then(g => g.GLOBAL_ROUTES)
      },
      {
        path: 'admin',
        data: { breadcrumb: 'Admin' },
        loadChildren: () => import('./admin/admin.route').then(a => a.ADMIN_ROUTES)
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
      },
      {
        path: 'mechanic',
        data: { breadcrumb: 'MECHANIC' },
        loadChildren: () => import('./fleet-maintenance/mechanic/mechanic.routes').then((c) => c.MECHANIC_ROUTES)
      },
      {
        path: 'work-item-skill-mapping',
        data: { breadcrumb: 'Work Item Skill Mapping' },
        loadChildren: () => import('./fleet-maintenance/maintenace-work-item/maintenance-work.routes').then((c) => c.MAINTENANCE_WORK_ITEM_ROUTES)
      },
      {
        path: 'preventive-schedule',
        data: { breadcrumb: 'Preventive schedule' },
        loadChildren: () => import('./fleet-maintenance/preventive-schedule/preventive-schedule.routes').then((c) => c.PREVENTIVE_SCHEDULE_ROUTES)
      },
      {
        path: 'item-work-group',
        data: { breadcrumb: 'Item Work Group' },
        loadChildren: () => import('./fleet-maintenance/item-work-group/item-work-group.routes').then((c) => c.ITEM_WORK_GROUP)
      }
    ]
  }
];


