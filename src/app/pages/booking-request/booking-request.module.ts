import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

// Routes
const routes: Routes = [
  {
    path: '',
    redirectTo: 'list',
    pathMatch: 'full'
  },
  {
    path: 'list',
    loadComponent: () => import('./index').then(m => m.BookingRequestListComponent)
  },
  {
    path: 'execution-plan',
    loadComponent: () => import('./index').then(m => m.BrExecutionPlanComponent)
  },
  {
    path: 'create',
    data: { breadcrumb: 'Booking Request Form' },
    loadComponent: () => import('./index').then(m => m.BookingRequestCreateComponent)
  },
  {
    path: 'view/:id',
    loadComponent: () => import('./index').then(m => m.BookingRequestViewComponent)
  },
  {
    path: 'edit/:id',
    loadComponent: () => import('./index').then(m => m.BookingRequestEditComponent)
  },
  {
    path: 'status',
    loadComponent: () => import('./index').then(m => m.BookingRequestStatusComponent)
  },
  // Generic config routes (move under /operations)
  // Remove from booking-request routes, add to operations module
];

@NgModule({
  imports: [
    RouterModule.forChild(routes)
  ]
})
export class BookingRequestModule { }
