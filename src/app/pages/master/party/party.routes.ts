import { Routes } from "@angular/router";
import { PartyComponent } from "./party.component";
import { CustomerComponent } from "./customer/customer.component";
import { VendorComponent } from "./vendor/vendor.component";

export const PARTY_ROUTES: Routes = [
    {
        path: '',
        component: PartyComponent,
        children: [
            { path: 'customer', data: { breadcrumb: 'Customer' }, component: CustomerComponent },
            { path: 'vendor', data: { breadcrumb: 'Vendor' }, component: VendorComponent }
        ]
    }
]