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
    //   {
    //     path: 'another-master',
    //     loadChildren: () =>
    //       import('./another-master/another-master.routes').then(m => m.ANOTHER_MASTER_ROUTES)
    //   }
      // Add more masters here
    ]
  }
];


