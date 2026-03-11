import { Routes } from '@angular/router';
import { GeoLocationComponent } from './geo-location.component';
import { StateListComponent } from './state/state.component';
import { RegionListComponent } from './region/region.component';
import { CountryComponent } from './country/country.component';
import { CityComponent } from './city/city.component';
import { ZoneComponent } from './zone/zone.component';
import { SubZoneComponent } from './sub-zone/sub-zone.component';
import { PostalCodeComponent } from './postal-code/postal-code.component';
import { SuburbComponent } from './suburb/suburb.component';
import { MasterFormComponent } from '@/shared/master-form.component';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';
import { GpsDataComponent } from './gps-data/gps-data.component';
import { GpsPovComponent } from './gps-pov/gps-pov.component';

export const GEO_LOCATION_ROUTES: Routes = [
  { 
    path: 'state', 
    data: { breadcrumb: 'State' }, 
    component: StateListComponent
  },
  { 
    path: 'state/state-form', 
    data: { breadcrumb: 'State Form' }, 
    component: MasterFormComponent,
    canActivate: [FormAccessGuard]
  },
  { 
    path: 'region', 
    data: { breadcrumb: 'Region' }, 
    component: RegionListComponent
  },
  { 
    path: 'region/region-form', 
    data: { breadcrumb: 'Region Form' }, 
    component: MasterFormComponent,
    canActivate: [FormAccessGuard]
  },
  { 
    path: 'country', 
    data: { breadcrumb: 'Country' }, 
    component: CountryComponent
  },
  { 
    path: 'country/country-form', 
    data: { breadcrumb: 'Country Form' }, 
    component: MasterFormComponent,
    canActivate: [FormAccessGuard]
  },
  { 
    path: 'city', 
    data: { breadcrumb: 'City' }, 
    component: CityComponent
  },
  { 
    path: 'city/city-form', 
    data: { breadcrumb: 'City Form' }, 
    component: MasterFormComponent,
    canActivate: [FormAccessGuard]
  },
  { 
    path: 'zone', 
    data: { breadcrumb: 'Zone' }, 
    component: ZoneComponent
  },
  { 
    path: 'zone/zone-form', 
    data: { breadcrumb: 'Zone Form' }, 
    component: MasterFormComponent,
    canActivate: [FormAccessGuard]
  },
  { 
    path: 'sub-zone', 
    data: { breadcrumb: 'Sub-Zone' }, 
    component: SubZoneComponent
  },
  { 
    path: 'sub-zone/sub-zone-form', 
    data: { breadcrumb: 'Sub-Zone Form' }, 
    component: MasterFormComponent,
    canActivate: [FormAccessGuard]
  },
  { 
    path: 'postal-code', 
    data: { breadcrumb: 'Postal-Code' }, 
    component: PostalCodeComponent
  },
  { 
    path: 'postal-code/postal-code-form', 
    data: { breadcrumb: 'Postal-Code Form' }, 
    component: MasterFormComponent,
    canActivate: [FormAccessGuard]
  },
  { 
    path: 'Suburb', 
    data: { breadcrumb: 'Suburb' }, 
    component: SuburbComponent
  },
  { 
    path: 'Suburb/suburb-form', 
    data: { breadcrumb: 'Suburb Form' }, 
    component: MasterFormComponent,
    canActivate: [FormAccessGuard]
  },
  {
    path: 'gps-data',
    data: { breadcrumb: 'GPS Data' },
    component: GpsDataComponent
  },
  {
    path: 'gps-pov',
    data: { breadcrumb: 'GPS Point of Interest' },
    component: GpsPovComponent
  }
]; 