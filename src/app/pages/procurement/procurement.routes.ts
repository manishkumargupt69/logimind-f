import { Routes } from "@angular/router";
import { ProcurementComponent } from "./procurement.component";
import { PurchaserequisitionComponent } from "./purchaserequisition/purchaserequisition.component";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";
import { RfqComponent } from "./rfq/rfq.component";
import { PoComponent } from "./po/po.component";
import { GsrnComponent } from "./gsrn/gsrn.component";
import { VendorPortalComponent } from "./vendor-portal/vendor-portal.component";
import { ApprovalComponent } from "./approval/approval.component";
import { PrTableComponent } from "./pr-table/pr-table.component";
import { GsrnFormComponent } from "./gsrn/gsrn-form/gsrn-form.component";
import { BidrfqResponseComponent } from "./bidrfq-response/bidrfq-response.component";
import { VendorTeamComponent } from "./vendor-team/vendor-team.component";
import { BidCompletedComponent } from "./bid-completed/bid-completed.component";
import { VendorTeamFormComponent } from "./vendor-team-form/vendor-team-form.component";
import { VendorEquipmentFormComponent } from "./vendor-equipment/vendor-equipment-form/vendor-equipment-form.component";
import { VendorEquipmentComponent } from "./vendor-equipment/vendor-equipment.component";

export const PROCUREMENT_ROUTES: Routes = [
  {
    path: '',
    component: ProcurementComponent,
    children: [
      {
        path: 'purchaserequisition',
        data: { breadcrumb: 'PR' },
        component: PurchaserequisitionComponent
      },
      {
        path: 'purchaserequisition/purchaserequisition-form',
        data: { breadcrumb: 'PR Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
      },
      {
        path: 'vendorTeam',
        data: { breadcrumb: 'Vendor Team' },
        component: VendorTeamComponent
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
        component: GsrnFormComponent,
        // canActivate: [FormAccessGuard]
      },
      {
        path: 'bidPending',
        data: { breadcrumb: 'Vendor Portal' },
        component: VendorPortalComponent
      },
      {
        path: 'bidCompleted',
        data: { breadcrumb: 'Bid Completed'},
        component: BidCompletedComponent
      },
      {
        path: 'approval',
        data: { breadcrumb: 'Approval' },
        component: ApprovalComponent
      },
      {
        path: 'prTable',
        data: { breadcrumb: 'PR Form' },
        component: PrTableComponent
      },
      {
        path: 'bid-rfq-response',
        data: { breadcrumb: 'Bid RFQ Response' },
        component: BidrfqResponseComponent
      },
      {
        path: 'vendor-team-form',
        data: { breadcrumb: 'Teams Form' },
        component: VendorTeamFormComponent
       },
       {
        path: 'vendor-equipment-form',
        data: { breadcrumb: 'Equipments Form'},
        component: VendorEquipmentFormComponent
       },
       {
        path: 'vendorEquipment',
        data: { breadcrumb: 'Equipments'},
        component: VendorEquipmentComponent
       }
    ]
  }
]