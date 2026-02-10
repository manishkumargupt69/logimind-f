import { Routes } from "@angular/router";
import { PartyComponent } from "./party.component";
import { CustomerComponent } from "./customer/customer.component";
import { VendorComponent } from "./vendor/vendor.component";
import { MasterFormComponent } from '@/shared/master-form.component';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';
import { CustomerContractComponent } from "./customer-contract/customer-contract.component";
import { BillingPartyComponent } from "./billing-party/billing-party.component";
import { PaymentTermsComponent } from "./payment-terms/payment-terms.component";
import { VehicleTypeComponent } from "./vehicle-type/vehicle-type.component";
import { DriverComponent } from "./driver/driver.component";
import { VehicleComponent } from "./vehicle/vehicle.component";
import { StoreComponent } from "./store/store.component";
import { FleetTrafficComponent } from "./fleet-traffic/fleet-traffic.component";
import { ContractFormComponent } from "./customer-contract/contract-form/contract-form.component";
import { DailyFuelRateComponent } from "./daily-fuel-rate/daily-fuel-rate.component";
import { TripAdvanceBudgetMatrixComponent } from "./trip-advance-budget-matrix/trip-advance-budget-matrix.component";
import { EventComponent } from "./event/event.component";
import { EventFormComponent } from "./event/event-form/event-form.component";
import { SubEventFormComponent } from "./event/sub-event-form/sub-event-form.component";
import { VehicleEventComponent } from "./vehicle-event/vehicle-event.component";
import { VendorTeamComponent } from "./vendor-team/vendor-team.component";

export const PARTY_ROUTES: Routes = [
    {
        path: 'customer',
        data: { breadcrumb: 'Customer' },
        component: CustomerComponent
    },
    {
        path: 'customer/customer-form',
        data: { breadcrumb: 'Customer master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'vendor',
        data: { breadcrumb: 'Vendor' },
        component: VendorComponent
    },
    {
        path: 'vendor/vendor-form',
        data: { breadcrumb: 'Vendor master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'customer-contract',
        data: { breadcrumb: 'Customer Contract Master' },
        component: CustomerContractComponent
    },
    {
        path: 'customer-contract/customer-contract-form',
        data: { breadcrumb: 'Customer Contract Master Form' },
        component: ContractFormComponent,
        // canActivate: [FormAccessGuard]
    },
    {
        path: 'billing-party',
        data: { breadcrumb: 'Billing Party' },
        component: BillingPartyComponent
    },
    {
        path: 'billing-party/billing-party-form',
        data: { breadcrumb: 'billing-party Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'paymentTerm',
        data: { breadcrumb: 'Payment Term' },
        component: PaymentTermsComponent
    },
    {
        path: 'PaymentTerm/PaymentTerm-party-form',
        data: { breadcrumb: 'PaymentTerm Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'vehicle-type',
        data: { breadcrumb: 'Vehicle Type' },
        component: VehicleTypeComponent
    },
    {
        path: 'vehicle-type/vehicle-type-form',
        data: { breadcrumb: 'Vehicle Type Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'driver',
        data: { breadcrumb: 'Driver' },
        component: DriverComponent
    },
    {
        path: 'driver/driver-form',
        data: { breadcrumb: 'Driver Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'vehicle',
        data: { breadcrumb: 'Vehicle' },
        component: VehicleComponent
    },
    {
        path: 'vehicle/vehicle-form',
        data: { breadcrumb: 'Vehicle master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'store',
        data: { breadcrumb: 'Store' },
        component: StoreComponent
    },
    {
        path: 'store/store-form',
        data: { breadcrumb: 'Store Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'fleet-traffic',
        data: { breadcrumb: 'Fleet Traffic' },
        component: FleetTrafficComponent
    },
    {
        path: 'fleet-traffic/fleet-traffic-form',
        data: { breadcrumb: 'Fleet Traffic Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'daily-fuel-rate',
        data: { breadcrumb: 'Daily Fuel Rate' },
        component: DailyFuelRateComponent
    },
    {
        path: 'daily-fuel-rate/daily-fuel-rate-form',
        data: { breadcrumb: 'Daily Fuel Rate Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'trip-advance-budget-matrix',
        data: { breadcrumb: 'Trip Advance Budget Matrix' },
        component: TripAdvanceBudgetMatrixComponent
    },
    {
        path: 'trip-advance-budget-matrix/trip-advance-budget-matrix-form',
        data: { breadcrumb: 'Trip Advance Budget Matrix Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'event',
        data: { breadcrumb: 'Event/Sub Event' },
        component: EventComponent
    },
    {
        path: 'event/event-form',
        data: { breadcrumb: 'Event/Sub Event Form' },
        component: EventFormComponent
    },
    {
        path: 'event/sub-event-form',
        data: { breadcrumb: 'Event/Sub Event Form' },
        component: SubEventFormComponent
    },
    {
        path: 'vehicle-event',
        data: { breadcrumb: 'Vehicle Event' },
        component: VehicleEventComponent
    },
    {
        path: 'vehicle-event/vehicle-event-form',
        data: { breadcrumb: 'Vehicle Event Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'vendor-team-form',
        data: { breadcrumb: 'Vendor Team Form' },
        component: VendorTeamComponent
    }
]