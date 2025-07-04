import { Routes } from '@angular/router';
import { GeoLocationComponent } from './geo-location.component';
import { StateListComponent } from './state/state.component';
import { DistrictComponent } from './district/district.component';
import { RegionListComponent } from './region/region.component';
import { CountryComponent } from './country/country.component';
import { CityComponent } from './city/city.component';
import { ZoneComponent } from './zone/zone.component';
import { SubZoneComponent } from './sub-zone/sub-zone.component';
import { PostalCodeComponent } from './postal-code/postal-code.component';
import { SuburbComponent } from './suburb/suburb.component';
import { registerDispatcher } from 'node_modules/@angular/core/event_dispatcher.d-K56StcHr';

export const GEO_LOCATION_ROUTES: Routes = [
  {
    path: '',
    component: GeoLocationComponent,
    children: [
      { path: 'state', component: StateListComponent },
      { path: 'district', component: DistrictComponent },
      { path: 'region', component: RegionListComponent},
      { path: 'country', component: CountryComponent },
      { path: 'city', component: CityComponent },
      { path: 'zone', component: ZoneComponent },
      { path: 'sub-zone', component: SubZoneComponent },
      { path: 'postal-code', component: PostalCodeComponent },
      { path: 'Suburb', component: SuburbComponent },

    ]
  }
]; 