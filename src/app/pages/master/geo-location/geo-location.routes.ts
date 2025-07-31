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
      { path: 'state', data: { breadcrumb: 'State' }, component: StateListComponent },
      { path: 'district', data: { breadcrumb: 'District' }, component: DistrictComponent },
      { path: 'region', data: { breadcrumb: 'Region' }, component: RegionListComponent },
      { path: 'country', data: { breadcrumb: 'Country' }, component: CountryComponent },
      { path: 'city', data: { breadcrumb: 'City' }, component: CityComponent },
      { path: 'zone', data: { breadcrumb: 'Zone' }, component: ZoneComponent },
      { path: 'sub-zone', data: { breadcrumb: 'Sub-Zone' }, component: SubZoneComponent },
      { path: 'postal-code', data: { breadcrumb: 'Postal-Code' }, component: PostalCodeComponent },
      { path: 'Suburb', data: { breadcrumb: 'Suburb' }, component: SuburbComponent }
    ]
  }
]; 