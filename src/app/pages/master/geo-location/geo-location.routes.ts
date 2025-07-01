import { Routes } from '@angular/router';
import { GeoLocationComponent } from './geo-location.component';
import { StateComponent } from './state/state.component';
import { DistrictComponent } from './district/district.component';

export const GEO_LOCATION_ROUTES: Routes = [
  {
    path: '',
    component: GeoLocationComponent,
    children: [
      { path: 'state', component: StateComponent },
      { path: 'district', component: DistrictComponent }
    ]
  }
]; 