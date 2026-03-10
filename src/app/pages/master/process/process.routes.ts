import { Routes } from "@angular/router";
import { ApplicationComponent } from "./application/application.component";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";
import { SubProcessComponent } from "./sub-process/sub-process.component";
import { SupportTicketComponent } from "./support-ticket/support-ticket.component";
import { SupportTicketFormComponent } from "./support-ticket/support-ticket-form/support-ticket-form.component";
import { ProcessMasterComponent } from "./process-master/process-master.component";
import { ProcessFormComponent } from "./process-master/process-form/process-form.component";
import { SubProcessFormComponent } from "./process-master/sub-process-form/sub-process-form.component";
import { StatusManagementComponent } from "./status-management/status-management.component";
import { Breadcrumb } from "primeng/breadcrumb";
import { AssignedTicketComponent } from "./assigned-ticket/assigned-ticket.component";
import { ProblemTypeComponent } from "./problem-type/problem-type.component";
import { ModuleComponent } from "./module/module.component";
import { ModuleFormComponent } from "./module/module-form/module-form.component";
import { SubModuleComponent } from "./module/sub-module/sub-module.component";
// import { BulkUploadComponent } from "./bulk-upload/bulk-upload.component";
// import { BulkuploadFormComponent } from "./bulk-upload/bulkupload-form/bulkupload-form.component";

export const PROCESS_ROUTES: Routes = [
    {
        path: 'application',
        data: { breadcrumb: 'Application Master' },
        component: ApplicationComponent
    },
    {
        path: 'application/application-form',
        data: { breadcrumb: 'Application Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'sub-process',
        data: { breadcrumb: 'Support Ticket Setup' },
        component: SubProcessComponent
    },
    {
        path: 'sub-process/sub-process-form',
        data: { breadcrumb: 'Support Ticket Setup Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'support-ticket',
        data: { breadcrumb: 'Support Ticket' },
        component: SupportTicketComponent
    },
    {
        path: 'support-ticket/support-ticket-form',
        data: { breadcrumb: 'Support Ticket Form' },
        component: SupportTicketFormComponent
    },
    {
        path: 'process',
        data: { breadcrumb: 'Process/Sub Process' },
        component: ProcessMasterComponent
    },
    {
        path: 'process/process-form',
        data: { breadcrumb: 'Process/Sub Process Form' },
        component: ProcessFormComponent,
    },
    {
        path: 'process/sub-process-form',
        data: { breadcrumb: 'Process/Sub Process Form' },
        component: SubProcessFormComponent
    },
    // {
    //     path: 'bulk-upload',
    //     data: { breadcrumb: 'Bulk Upload' },
    //     component: BulkUploadComponent
    // },
    // {
    //     path: 'bulk-upload/bulkupload-form',
    //     data: { breadcrumb: 'Bulk Upload Form' },
    //     component: BulkuploadFormComponent
    // }
    {
        path: 'status-management',
        data: { breadcrumb: 'Status Management' },
        component: StatusManagementComponent
    },
    {
        path: 'status-management/status-management-form',
        data: { breadcrumb: 'Status Management Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'tickets-assigned',
        data: { breadcrumb: 'Tickets Assigned'},
        component: AssignedTicketComponent
    },
    {
        path: 'problem-type',
        data: { breadcrumb: 'Problem Type' },
        component: ProblemTypeComponent
    },
    {
        path: 'problem-type/problem-type-form',
        data: { breadcrumb: 'Problem Type Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'module',
        data: { breadcrumb: 'Module/Sub-Module' },
        component: ModuleComponent
    },
    {
        path: 'module-form',
        data: { breadcrumb: 'Module/Sub-Module Form' },
        component: ModuleFormComponent
    },
    {
        path: 'module/sub-module-form',
        data: { breadcrumb: 'Module/Sub-Module Form' },
        component: SubModuleComponent
    }
]