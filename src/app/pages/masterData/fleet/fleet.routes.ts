import { FormAccessGuard } from '@/shared/guards/form-access.guard';
import { Routes } from '@angular/router';

export const FLEET_ROUTES: Routes = [
  {
    path: 'daily-fuel-rate',
    data: { breadcrumb: 'Daily Fuel Rate' },
    loadComponent: () => import('./daily-fuel-rate/daily-fuel-rate.component').then(m => m.DailyFuelRateComponent)
  },
  {
    path: 'driver',
    data: { breadcrumb: 'Driver Master' },
    loadComponent: () => import('./driver/driver.component').then(m => m.DriverComponent)
  },
  {
    path: 'driver/driver-form',
    data: { breadcrumb: 'Driver Master Form' },
    loadComponent: () => import('./driver/driver-form/driver-form.component').then(m => m.DriverFormComponent),
  },
  {
    path: 'fleet-traffic',
    data: { breadcrumb: 'Fleet Traffic' },
    loadComponent: () => import('./fleet-traffic/fleet-traffic.component').then(m => m.FleetTrafficComponent)
  },
  {
    path: 'service-network',
    data: { breadcrumb: 'Service Network' },
    loadComponent: () => import('./service-network/service-network.component').then(m => m.ServiceNetworkComponent)
  },
  {
    path: 'trailer',
    data: { breadcrumb: 'Trailer Master' },
    loadComponent: () => import('./trailer/trailer.component').then(m => m.TrailerComponent)
  },
  {
    path: 'trailer/trailer-form',
    data: { breadcrumb: 'Trailer Master Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'trip-advance-budget-matrix',
    data: { breadcrumb: 'Trip Advance Budget Matrix' },
    loadComponent: () => import('./trip-advance-budget-matrix/trip-advance-budget-matrix.component').then(m => m.TripAdvanceBudgetMatrixComponent)
  },
  {
    path: 'trip-advance-budget-matrix/trip-advance-budget-matrix-form',
    data: { breadcrumb: 'Trip Advance Budget Matrix Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'vehicle',
    data: { breadcrumb: 'Vehicle' },
    loadComponent: () => import('./vehicle/vehicle.component').then(m => m.VehicleComponent)
  },
  {
    path: 'vehicle/vehicle-form',
    data: { breadcrumb: 'Vehicle Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'vehicle-type',
    data: { breadcrumb: 'Vehicle Type' },
    loadComponent: () => import('./vehicle-type/vehicle-type.component').then(m => m.VehicleTypeComponent)
  },
  {
    path: 'vehicle-type/vehicle-type-form',
    data: { breadcrumb: 'Vehicle Type Form' },
    loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
    canActivate: [FormAccessGuard]
  },
  {
    path: 'trip-advance-master',
    data: { breadcrumb: 'Trip Advance/Sub Advance' },
    loadComponent: () => import('./trip-advance-master/trip-advance-master.component').then((m) => m.TripAdvanceMasterComponent)
  },
  {
    path: 'trip-advance-master/trip-advance-form',
    data: { breadcrumb: 'Trip Advance/Sub Advance Form' },
    loadComponent: () => import('./trip-advance-master/trip-advance-form/trip-advance-form.component').then((m) => m.TripAdvanceFormComponent)
  },
  {
    path: 'trip-advance-master/sub-advance-type-form',
    data: { breadcrumb: 'Trip Advance/Sub Advance Form' },
    loadComponent: () => import('./trip-advance-master/sub-advance-type-form/sub-advance-type-form.component').then((m) => m.SubAdvanceTypeFormComponent)
  },
];
