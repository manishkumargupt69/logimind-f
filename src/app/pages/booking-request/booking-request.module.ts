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
    path: 'create',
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
  {
    path: 'config-form',
    loadComponent: () => import('./config-form/config-form.component').then(m => m.ConfigFormComponent)
  }
];

@NgModule({
  imports: [
    RouterModule.forChild(routes)
  ]
})
export class BookingRequestModule { }
