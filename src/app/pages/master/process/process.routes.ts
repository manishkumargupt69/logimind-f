import { Routes } from "@angular/router";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";

export const PROCESS_ROUTES: Routes = [
    {
        path: 'application',
        data: { breadcrumb: 'Application Master' },
        loadComponent: () => import('./application/application.component').then((m) => m.ApplicationComponent)
    },
    {
        path: 'application/application-form',
        data: { breadcrumb: 'Application Master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'sub-process',
        data: { breadcrumb: 'Support Ticket Setup' },
        loadComponent: () => import('./sub-process/sub-process.component').then((m) => m.SubProcessComponent)
    },
    {
        path: 'sub-process/sub-process-form',
        data: { breadcrumb: 'Support Ticket Setup Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'support-ticket',
        data: { breadcrumb: 'Support Ticket' },
        loadComponent: () => import('./support-ticket/support-ticket.component').then((m) => m.SupportTicketComponent)
    },
    {
        path: 'support-ticket-grid',
        data: { breadcrumb: 'Support Ticket' },
        loadComponent: () => import('./support-ticket/support-ticket-grid/support-ticket-grid.component').then((m) => m.SupportTicketGridComponent)
    },
    {
        path: 'support-ticket/dashboard',
        data: { breadcrumb: 'Support Ticket Dashboard' },
        loadComponent: () => import('./support-ticket/support-ticket-dashboard.component').then((m) => m.SupportTicketDashboardComponent)
    },
    {
        path: 'support-ticket/support-ticket-form',
        data: { breadcrumb: 'Support Ticket Form' },
        loadComponent: () => import('./support-ticket/support-ticket-form/support-ticket-form.component').then((m) => m.SupportTicketFormComponent)
    },
    {
        path: 'process',
        data: { breadcrumb: 'Process/Sub Process' },
        loadComponent: () => import('./process-master/process-master.component').then((m) => m.ProcessMasterComponent)
    },
    {
        path: 'process/process-form',
        data: { breadcrumb: 'Process/Sub Process Form' },
        loadComponent: () => import('./process-master/process-form/process-form.component').then((m) => m.ProcessFormComponent)
    },
    {
        path: 'process/sub-process-form',
        data: { breadcrumb: 'Process/Sub Process Form' },
        loadComponent: () => import('./process-master/sub-process-form/sub-process-form.component').then((m) => m.SubProcessFormComponent)
    },
    {
        path: 'status-management',
        data: { breadcrumb: 'Status Management' },
        loadComponent: () => import('./status-management/status-management.component').then((m) => m.StatusManagementComponent)
    },
    {
        path: 'status-management/status-management-form',
        data: { breadcrumb: 'Status Management Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'tickets-assigned',
        data: { breadcrumb: 'Tickets Assigned' },
        loadComponent: () => import('./assigned-ticket/assigned-ticket.component').then((m) => m.AssignedTicketComponent)
    },
    {
        path: 'problem-type',
        data: { breadcrumb: 'Problem Type' },
        loadComponent: () => import('./problem-type/problem-type.component').then((m) => m.ProblemTypeComponent)
    },
    {
        path: 'problem-type/problem-type-form',
        data: { breadcrumb: 'Problem Type Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'my-ticket',
        data: { breadcrumb: 'My Tickets' },
        loadComponent: () => import('./my-ticket/my-ticket.component').then((m) => m.MyTicketComponent)
    },
    {
        path: 'bulk-file-upload',
        data: { breadcrumb: 'Bulk File Upload' },
        loadComponent: () => import('./bulk-file-upload/bulk-file-upload.component').then((m) => m.BulkFileUploadComponent)
    },
    {
        path: 'bulk-file-upload/excel-data',
        data: { breadcrumb: 'Excel Data' },
        loadComponent: () => import('./bulk-file-upload/excel-data/excel-data.component').then((m) => m.ExcelDataComponent)
    },
    {
        path: 'bulk-upload',
        data: { breadcrumb: 'Bulk Upload' },
        loadComponent: () => import('./bulk-upload/bulk-upload.component').then((m) => m.BulkUploadComponent)
    }
];
