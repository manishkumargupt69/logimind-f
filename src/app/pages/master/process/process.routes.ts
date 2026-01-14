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
        data: { breadcrumb: 'Sub Process' },
        component: SubProcessComponent
    },
    {
        path: 'sub-process/sub-process-form',
        data: { breadcrumb: 'Sub Process Form' },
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
    }
]