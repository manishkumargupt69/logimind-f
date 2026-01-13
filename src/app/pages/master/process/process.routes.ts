import { Routes } from "@angular/router";
import { ApplicationComponent } from "./application/application.component";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";
import { SubProcessComponent } from "./sub-process/sub-process.component";

export const PROCESS_ROUTES: Routes = [
    {
        path: 'application',
        data: {breadcrumb: 'Application Master'},
        component: ApplicationComponent
    },
    {
        path: 'application/application-form',
        data: {breadcrumb: 'Application Master Form'},
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'sub-process',
        data: {breadcrumb: 'Sub Process'},
        component: SubProcessComponent
    },
    {
        path: 'sub-process/sub-process-form',
        data: {breadcrumb: 'Sub Process Form'},
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    }
]