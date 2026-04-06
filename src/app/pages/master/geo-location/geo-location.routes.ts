import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const GEO_LOCATION_ROUTES: Routes = [
  {
    path: 'state',
    data: { breadcrumb: 'State' },
    loadComponent: () => import('./state/state.component').then((m) => m.StateListComponent)
  },
  {
    path: 'state/state-form',
    data: { breadcrumb: 'State Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'region',
    data: { breadcrumb: 'Region' },
    loadComponent: () => import('./region/region.component').then((m) => m.RegionListComponent)
  },
  {
    path: 'region/region-form',
    data: { breadcrumb: 'Region Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'country',
    data: { breadcrumb: 'Country' },
    loadComponent: () => import('./country/country.component').then((m) => m.CountryComponent)
  },
  {
    path: 'country/country-form',
    data: { breadcrumb: 'Country Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'city',
    data: { breadcrumb: 'City' },
    loadComponent: () => import('./city/city.component').then((m) => m.CityComponent)
  },
  {
    path: 'city/city-form',
    data: { breadcrumb: 'City Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'zone',
    data: { breadcrumb: 'Zone' },
    loadComponent: () => import('./zone/zone.component').then((m) => m.ZoneComponent)
  },
  {
    path: 'zone/zone-form',
    data: { breadcrumb: 'Zone Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'sub-zone',
    data: { breadcrumb: 'Sub-Zone' },
    loadComponent: () => import('./sub-zone/sub-zone.component').then((m) => m.SubZoneComponent)
  },
  {
    path: 'sub-zone/sub-zone-form',
    data: { breadcrumb: 'Sub-Zone Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'postal-code',
    data: { breadcrumb: 'Postal-Code' },
    loadComponent: () => import('./postal-code/postal-code.component').then((m) => m.PostalCodeComponent)
  },
  {
    path: 'postal-code/postal-code-form',
    data: { breadcrumb: 'Postal-Code Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'Suburb',
    data: { breadcrumb: 'Suburb' },
    loadComponent: () => import('./suburb/suburb.component').then((m) => m.SuburbComponent)
  },
  {
    path: 'Suburb/suburb-form',
    data: { breadcrumb: 'Suburb Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'gps-data',
    redirectTo: '/gps-data/gps',
    pathMatch: 'full'
  },
  {
    path: 'gps-pov',
    redirectTo: '/gps-data/point-of-interest',
    pathMatch: 'full'
  }
];
