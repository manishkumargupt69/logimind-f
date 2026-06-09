import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

// Routes
const routes: Routes = [
  {
    path: '',
    redirectTo: 'booking-request',
    pathMatch: 'full'
  },
  {
    path: 'booking-request',
    loadChildren: () => import('../booking-request/booking-request.module').then(m => m.BookingRequestModule)
  },
  {
    path: 'hub-management',
    loadChildren: () => import('./hub-management/hub-management.module').then(m => m.HubManagementModule)
  },
  {
    path: 'cn-management',
    loadChildren: () => import('./cn-management/cn-management.module').then(m => m.CnManagementModule)
  },
  // Future operations can be added here:
  {
    path: 'transport-job-planning',
    loadComponent: () => import('./transport-job-planning/transport-job-planning.component').then(m => m.TransportJobPlanningComponent)
  },

  {
    path: 'non-transport-job-planning/add',
    loadComponent: () => import('./non-transportation-job-planning/non-transportation-job-planning.component').then(m => m.NonTransportationJobPlanningComponent)
  },

  {
    path: 'non-transport-job-planning',
    loadComponent: () => import('./non-transport-job-planning-list/non-transport-job-planning-list.component').then(m => m.NonTransportJobPlanningListComponent)
  },

  {
    path: 'voucher',
    data: {breadcrumb: 'Operations'},
    loadComponent: () => import('./voucher/voucher.component').then(m => m.VoucherComponent)
  },

  {
    path: 'app-non-transport-job-planning',
    loadComponent: () => import('./app-non-transport-job-planning/non-transport-job-planning.component').then(m => m.NonTransportJobPlanningComponent)
  },

  {
    path: 'consignment',
    loadComponent: () => import('./consignment-note/consignment-note.component').then(m => m.ConsignmentNoteComponent)
  },
  {
  path: 'config-form',
  data: {breadcrumb: 'Form Configuration Form'},  
  loadComponent: () => import('./config-form/config-form.component').then(m => m.ConfigFormComponent)
  },
  {
  path: 'config-list',
  loadComponent: () => import('./config-form-list/config-form-list.component').then(m => m.ConfigFormListComponent)
  }
  // { path: 'tracking', loadChildren: () => import('../tracking/tracking.module').then(m => m.TrackingModule) },
  // { path: 'invoicing', loadChildren: () => import('../invoicing/invoicing.module').then(m => m.InvoicingModule) }
];

@NgModule({
  imports: [
    RouterModule.forChild(routes)
  ]
})
export class OperationsModule { }
