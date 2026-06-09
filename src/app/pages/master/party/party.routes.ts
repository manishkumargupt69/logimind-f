import { Routes } from "@angular/router";
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const PARTY_ROUTES: Routes = [
    {
        path: 'customer',
        data: { breadcrumb: 'Customer' },
        loadComponent: () => import('./customer/customer.component').then((m) => m.CustomerComponent)
    },
    {
        path: 'customer/customer-form',
        data: { breadcrumb: 'Customer master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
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
        path: 'customer-contract',
        data: { breadcrumb: 'Contract Master' },
        loadComponent: () => import('./customer-contract/customer-contract.component').then((m) => m.CustomerContractComponent)
    },
    {
        path: 'customer-contract/customer-contract-form',
        data: { breadcrumb: 'Contract Master Form' },
        loadComponent: () => import('./customer-contract/contract-form/contract-form.component').then((m) => m.ContractFormComponent)
    },
    {
        path: 'billing-party',
        data: { breadcrumb: 'Billing Party' },
        loadComponent: () => import('./billing-party/billing-party.component').then((m) => m.BillingPartyComponent)
    },
    {
        path: 'billing-party/billing-party-form',
        data: { breadcrumb: 'billing-party Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'paymentTerm',
        data: { breadcrumb: 'Payment Term' },
        loadComponent: () => import('./payment-terms/payment-terms.component').then((m) => m.PaymentTermsComponent)
    },
    {
        path: 'PaymentTerm/PaymentTerm-party-form',
        data: { breadcrumb: 'PaymentTerm Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'vehicle-type',
        data: { breadcrumb: 'Vehicle Type' },
        loadComponent: () => import('./vehicle-type/vehicle-type.component').then((m) => m.VehicleTypeComponent)
    },
    {
        path: 'vehicle-type/vehicle-type-form',
        data: { breadcrumb: 'Vehicle Type Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'driver',
        data: { breadcrumb: 'Driver' },
        loadComponent: () => import('./driver/driver.component').then((m) => m.DriverComponent)
    },
    {
        path: 'driver/driver-form',
        data: { breadcrumb: 'Driver Form' },
        loadComponent: () => import('./driver/driver-form/driver-form.component').then((m) => m.DriverFormComponent),
        // canActivate: [FormAccessGuard]
    },
    {
        path: 'vehicle',
        data: { breadcrumb: 'Vehicle' },
        loadComponent: () => import('./vehicle/vehicle.component').then((m) => m.VehicleComponent)
    },
    {
        path: 'vehicle/vehicle-form',
        data: { breadcrumb: 'Vehicle master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'store',
        data: { breadcrumb: 'Store' },
        loadComponent: () => import('./store/store.component').then((m) => m.StoreComponent)
    },
    {
        path: 'store/store-form',
        data: { breadcrumb: 'Store Form' },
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
        path: 'trip-advance-budget-matrix',
        data: { breadcrumb: 'Trip Advance Budget Matrix' },
        loadComponent: () => import('./trip-advance-budget-matrix/trip-advance-budget-matrix.component').then((m) => m.TripAdvanceBudgetMatrixComponent)
    },
    {
        path: 'trip-advance-budget-matrix/trip-advance-budget-matrix-form',
        data: { breadcrumb: 'Trip Advance Budget Matrix Form' },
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
        path: 'trailer',
        data: { breadcrumb: 'Trailer' },
        loadComponent: () => import('./trailer/trailer.component').then((m) => m.TrailerComponent)
    },
    {
        path: 'trailer/trailer-form',
        data: { breadcrumb: 'Trailer Form' },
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
