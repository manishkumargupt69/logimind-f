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
import { MasterFormComponent } from '@/shared/master-form.component';

export const GEO_LOCATION_ROUTES: Routes = [
  {
    path: '',
    component: GeoLocationComponent,
    children: [
      { 
        path: 'state', 
        data: { breadcrumb: 'State' }, 
        component: StateListComponent
      },
      { 
        path: 'state/state-form', 
        data: { breadcrumb: 'State Form' }, 
        component: MasterFormComponent
      },
      { 
        path: 'district', 
        data: { breadcrumb: 'District' }, 
        component: DistrictComponent
      },
      { 
        path: 'district/district-form', 
        data: { breadcrumb: 'District Form' }, 
        component: MasterFormComponent
      },
      { 
        path: 'region', 
        data: { breadcrumb: 'Region' }, 
        component: RegionListComponent
      },
      { 
        path: 'region/region-form', 
        data: { breadcrumb: 'Region Form' }, 
        component: MasterFormComponent
      },
      { 
        path: 'country', 
        data: { breadcrumb: 'Country' }, 
        component: CountryComponent
      },
      { 
        path: 'country/country-form', 
        data: { breadcrumb: 'Country Form' }, 
        component: MasterFormComponent
      },
      { 
        path: 'city', 
        data: { breadcrumb: 'City' }, 
        component: CityComponent
      },
      { 
        path: 'city/city-form', 
        data: { breadcrumb: 'City Form' }, 
        component: MasterFormComponent
      },
      { 
        path: 'zone', 
        data: { breadcrumb: 'Zone' }, 
        component: ZoneComponent
      },
      { 
        path: 'zone/zone-form', 
        data: { breadcrumb: 'Zone Form' }, 
        component: MasterFormComponent
      },
      { 
        path: 'sub-zone', 
        data: { breadcrumb: 'Sub-Zone' }, 
        component: SubZoneComponent
      },
      { 
        path: 'sub-zone/sub-zone-form', 
        data: { breadcrumb: 'Sub-Zone Form' }, 
        component: MasterFormComponent
      },
      { 
        path: 'postal-code', 
        data: { breadcrumb: 'Postal-Code' }, 
        component: PostalCodeComponent
      },
      { 
        path: 'postal-code/postal-code-form', 
        data: { breadcrumb: 'Postal-Code Form' }, 
        component: MasterFormComponent
      },
      { 
        path: 'Suburb', 
        data: { breadcrumb: 'Suburb' }, 
        component: SuburbComponent
      },
      { 
        path: 'Suburb/suburb-form', 
        data: { breadcrumb: 'Suburb Form' }, 
        component: MasterFormComponent
      }
    ]
  }
]; 