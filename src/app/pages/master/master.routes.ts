import { Routes } from '@angular/router';
import { MasterComponent } from './master.component';

export const MASTER_ROUTES: Routes = [
  {
    path: '',
    component: MasterComponent,
    children: [
      {
        path: 'geo-location',
        loadChildren: () => import('./geo-location/geo-location.routes').then(m => m.GEO_LOCATION_ROUTES)
      },
      {
        path: 'client',
        loadChildren: () => import('./client/client.routes').then(c => c.CLIENT_ROUTES)
      },
      {
        path: 'config',
        loadChildren: () => import('./config/config.routes').then(c => c.CONFIG_ROUTES)
      },
      {
        path: 'org',
        loadChildren: () => import('./org/org.routes').then(o => o.ORG_ROUTES)
      },
      {
        path: 'network',
        loadChildren: () => import('./network/network.routes').then(n => n.NETWORK_ROUTES)
      },
      {
        path: 'item',
        loadChildren: () => import('./item/item.routes').then(i => i.ITEM_ROUTES)
      },
      {
        path: 'party',
        loadChildren: () => import('./party/party.routes').then(p => p.PARTY_ROUTES)
      },
      {
        path: 'ghu',
        loadChildren: () => import('./ghu/ghu.routes').then(g => g.GHU_ROUTES)
      },
      {
        path: 'general-code',
        loadChildren: () => import('./generalCode/general-code.route').then(g => g.GENERAL_ROUTES)
      }
      // Add more masters here
    ]
  }
];


