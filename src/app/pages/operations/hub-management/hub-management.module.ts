import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { RouterModule, Routes } from '@angular/router';
import { HubManagementComponent } from './hub-management.component';
import { HubManagementLandingComponent } from './hub-management-landing.component';
import { HubReceiptComponent } from './hub-receipt/hub-receipt.component';
import { HubLoadingComponent } from './hub-loading/hub-loading.component';
import { HubInventoryComponent } from './hub-inventory/hub-inventory.component';
import { FreightConversionComponent } from './freight-conversion/freight-conversion.component';
import { CollectionSummaryComponent } from './collection-summary/collection-summary.component';
import { FailedDeliveryComponent } from './failed-delivery/failed-delivery.component';
import { FreightConsolidationComponent } from './freight-consolidation/freight-consolidation.component';
import { BayTransferListComponent } from './baytransfer/baytransfer.component';

const routes: Routes = [
  { path: '', component: HubManagementLandingComponent },
  { path: 'receipt', component: HubReceiptComponent },
  { path: 'loading', component: HubLoadingComponent },
  { path: 'inventory', component: HubInventoryComponent },
  { path: 'freight-conversion', component: FreightConversionComponent },
  { path: 'freight-consolidation', component: FreightConsolidationComponent },
  { path: 'bay-transfer', component: BayTransferListComponent },
  { path: 'collection-summary', component: CollectionSummaryComponent },
  { path: 'failed-delivery', component: FailedDeliveryComponent }
];

@NgModule({
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    TableModule,
    DropdownModule,
    CalendarModule,
    ButtonModule,
    InputTextModule,
    RouterModule.forChild(routes),
    HubManagementComponent,
    HubReceiptComponent,
    HubLoadingComponent,
    HubInventoryComponent,
    FreightConversionComponent,
    BayTransferListComponent,
    CollectionSummaryComponent,
    FailedDeliveryComponent,
    HubManagementLandingComponent,
    FreightConsolidationComponent
  ]
})
export class HubManagementModule { }
