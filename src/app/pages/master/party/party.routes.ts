import { Routes } from "@angular/router";
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const PARTY_ROUTES: Routes = [
    {
        path: 'vendor',
        data: { breadcrumb: 'Vendor' },
        loadComponent: () => import('./vendor/vendor.component').then((m) => m.VendorComponent)
    },
    {
        path: 'vendor/vendor-form',
        data: { breadcrumb: 'Vendor master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'fleet-traffic',
        data: { breadcrumb: 'Fleet Traffic' },
        loadComponent: () => import('./fleet-traffic/fleet-traffic.component').then((m) => m.FleetTrafficComponent)
    },
    {
        path: 'fleet-traffic/fleet-traffic-form',
        data: { breadcrumb: 'Fleet Traffic Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'daily-fuel-rate',
        data: { breadcrumb: 'Daily Fuel Rate' },
        loadComponent: () => import('./daily-fuel-rate/daily-fuel-rate.component').then((m) => m.DailyFuelRateComponent)
    },
    {
        path: 'daily-fuel-rate/daily-fuel-rate-form',
        data: { breadcrumb: 'Daily Fuel Rate Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'event',
        data: { breadcrumb: 'Event/Sub Event' },
        loadComponent: () => import('./event/event.component').then((m) => m.EventComponent)
    },
    {
        path: 'event/event-form',
        data: { breadcrumb: 'Event/Sub Event Form' },
        loadComponent: () => import('./event/event-form/event-form.component').then((m) => m.EventFormComponent)
    },
    {
        path: 'event/sub-event-form',
        data: { breadcrumb: 'Event/Sub Event Form' },
        loadComponent: () => import('./event/sub-event-form/sub-event-form.component').then((m) => m.SubEventFormComponent)
    },
    {
        path: 'vehicle-event',
        data: { breadcrumb: 'Vehicle Event' },
        loadComponent: () => import('./vehicle-event/vehicle-event.component').then((m) => m.VehicleEventComponent)
    },
    {
        path: 'vehicle-event/vehicle-event-form',
        data: { breadcrumb: 'Vehicle Event Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'driverCounselling',
        data: { breadcrumb: 'Driver Counselling' },
        loadComponent: () => import('./driver-counselling/driver-counselling.component').then((m) => m.DriverCounsellingComponent)
    },
    {
        path: 'driverCounselling/driverCounselling-form',
        data: { breadcrumb: 'Driver Counselling Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'vehicle-model',
        data: { breadcrumb: 'Vehicle Model' },
        loadComponent: () => import('./vehicle-type-model/vehicle-type-model.component').then((m) => m.VehicleTypeModelComponent)
    },
    {
        path: 'vehicle-model/vehicle-type-model-form',
        data: { breadcrumb: 'Vehicle Model Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    }
];
