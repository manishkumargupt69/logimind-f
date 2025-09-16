import { Routes } from "@angular/router";
import { PurchasingprocessComponent } from "./purchasingprocess.component";
import { PurchaserequisitionComponent } from "./purchaserequisition/purchaserequisition.component";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";

export const PURCHASING_PROCESS_ROUTES: Routes = [
    {
        path: '',
        component: PurchasingprocessComponent,
        children: [
            {
                path: 'purchaserequisition',
                data: { breadcrumb: 'Purchase Requisition' },
                component: PurchaserequisitionComponent
            },
            {
                path: 'purchaserequisition/purchaserequisition-form',
                data: { breadcrumb: 'Purchase Requisition Form' },
                component: MasterFormComponent,
                canActivate: [FormAccessGuard]
            },
        ]
    }
];