import { Routes } from "@angular/router";
import { PurchasingprocessComponent } from "./purchasingprocess.component";
import { PurchaserequisitionComponent } from "./purchaserequisition/purchaserequisition.component";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";
import { RfqComponent } from "./rfq/rfq.component";
import { PoComponent } from "./po/po.component";
import { VendorPortalComponent } from "./vendor-portal/vendor-portal.component";
import { GsrnComponent } from "./gsrn/gsrn.component";
import { PrTableComponent } from "./pr-table/pr-table.component";
import { ApprovalComponent } from "./approval/approval.component";

export const PURCHASING_PROCESS_ROUTES: Routes = [
    {
        path: '',
        component: PurchasingprocessComponent,
        children: [
            {
                path: 'approval',
                data: { breadcrumb: ' approval' },
                component: ApprovalComponent
            },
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
            {
                path: 'rfq',
                data: { breadcrumb: 'RFQ' },
                component: RfqComponent
            },
            {
                path: 'rfq/rfq-form',
                data: { breadcrumb: 'RFQ Form' },
                component: MasterFormComponent,
                canActivate: [FormAccessGuard]
            },
            {
                path: 'po',
                data: { breadcrumb: 'PO' },
                component: PoComponent
            },
            {
                path: 'po/po-form',
                data: { breadcrumb: 'PO Form' },
                component: MasterFormComponent,
                canActivate: [FormAccessGuard]
            },
            {
                path: 'gsrn',
                data: { breadcrumb: 'GSRN' },
                component: GsrnComponent
            },
            {
                path: 'gsrn/gsrn-form',
                data: { breadcrumb: 'GSRN Form' },
                component: MasterFormComponent,
                canActivate: [FormAccessGuard]
            },
            {
                path: 'vendor-portal',
                data: { breadcrumb: 'Vendor Portal' },
                component: VendorPortalComponent
            },
            {
                path: 'prTable',
                data: { breadcrumb: 'Rfq Table Form' },
                component: PrTableComponent
            },

        ]
    }
];