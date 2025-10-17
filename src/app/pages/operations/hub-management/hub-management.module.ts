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
import { BayTransferComponent } from './bay-transfer/bay-transfer.component';
import { CollectionSummaryComponent } from './collection-summary/collection-summary.component';
import { FailedDeliveryComponent } from './failed-delivery/failed-delivery.component';

const routes: Routes = [
  { path: '', component: HubManagementLandingComponent },
  { path: 'receipt', component: HubReceiptComponent },
  { path: 'loading', component: HubLoadingComponent },
  { path: 'inventory', component: HubInventoryComponent },
  { path: 'freight-conversion', component: FreightConversionComponent },
  { path: 'bay-transfer', component: BayTransferComponent },
  { path: 'collection-summary', component: CollectionSummaryComponent },
  { path: 'failed-delivery', component: FailedDeliveryComponent }
];

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    TableModule,
    DropdownModule,
    CalendarModule,
    ButtonModule,
    InputTextModule,
    HubManagementComponent,
    HubReceiptComponent,
    HubLoadingComponent,
    HubInventoryComponent,
    FreightConversionComponent,
    BayTransferComponent,
    CollectionSummaryComponent,
    FailedDeliveryComponent,
  HubManagementLandingComponent,
  RouterModule.forChild(routes)
  ]
})
export class HubManagementModule { }
