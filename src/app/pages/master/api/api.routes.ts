import { Routes } from "@angular/router";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";
import { ApiListFormComponent } from "./api-list-form/api-list-form.component";
import { AiApiLogComponent } from "@/pages/utility/ai-api-log/ai-api-log.component";
import { LogExecutionComponent } from "./log-execution/log-execution.component";


export const API_ROUTES: Routes = [
    {
        path: 'api-module',
        data: { breadcrumb: 'API Module' },
        component: ApiListFormComponent
    },
    {
        path: 'api-module/form',
        data: { breadcrumb: 'API Module Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard],
    },
    {
        path: 'api-execution',
        data: { breadcrumb: 'API Execution Log' },
        component: LogExecutionComponent
    }
]