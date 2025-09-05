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
    path: 'service-jobs',
    loadComponent: () => import('./service-jobs/service-jobs.component').then(m => m.ServiceJobsComponent)
  },
  // Future operations can be added here:
  {
    path: 'consignment',
    loadComponent: () => import('./consignment-note/consignment-note.component').then(m => m.ConsignmentNoteComponent)
  }  // { path: 'tracking', loadChildren: () => import('../tracking/tracking.module').then(m => m.TrackingModule) },
  // { path: 'invoicing', loadChildren: () => import('../invoicing/invoicing.module').then(m => m.InvoicingModule) }
];

@NgModule({
  imports: [
    RouterModule.forChild(routes)
  ]
})
export class OperationsModule { }
