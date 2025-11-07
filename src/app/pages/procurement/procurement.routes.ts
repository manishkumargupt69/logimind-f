import { Routes } from "@angular/router";
import { ProcurementComponent } from "./procurement.component";
import { PurchaserequisitionComponent } from "./purchaserequisition/purchaserequisition.component";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";
import { RfqComponent } from "./rfq/rfq.component";
import { PoComponent } from "./po/po.component";
import { GsrnComponent } from "./gsrn/gsrn.component";
import { VendorPortalComponent } from "./vendor-portal/vendor-portal.component";
import { ApprovalComponent } from "./purchasingprocess/approval/approval.component";
import { PrTableComponent } from "./purchasingprocess/pr-table/pr-table.component";

export const PROCUREMENT_ROUTES: Routes = [
  {
    path: '',
    component: ProcurementComponent,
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
        path: 'approval',
        data: { breadcrumb: 'Approval' },
        component: ApprovalComponent
      },
      {
        path: 'prTable',
        data: { breadcrumb: 'PR Table Form' },
        component: PrTableComponent
      },
    ]
  }
]