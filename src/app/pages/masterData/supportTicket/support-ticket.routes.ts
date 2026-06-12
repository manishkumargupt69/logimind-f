import { Routes } from '@angular/router';

export const SUPPORT_TICKET_ROUTES: Routes = [
  {
    path: 'application',
    data: { breadcrumb: 'Application' },
    loadComponent: () => import('./application/application.component').then(m => m.ApplicationComponent)
  },
  {
    path: 'problem-type',
    data: { breadcrumb: 'Problem Type' },
    loadComponent: () => import('./problem-type/problem-type.component').then(m => m.ProblemTypeComponent)
  },
  {
    path: 'support-ticket-setup',
    data: { breadcrumb: 'Support Ticket Setup' },
    loadComponent: () => import('./support-ticket-setup/support-ticket-setup.component').then(m => m.SupportTicketSetupComponent)
  }
];
