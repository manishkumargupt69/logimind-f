import { Routes } from "@angular/router";
import { PartyComponent } from "./party.component";
import { CustomerComponent } from "./customer/customer.component";
import { VendorComponent } from "./vendor/vendor.component";

export const PARTY_ROUTES: Routes = [
    {
        path: '',
        component: PartyComponent,
        children: [
            { path: 'customer', component: CustomerComponent },
            { path: 'vendor', component: VendorComponent }
        ]
    }
]