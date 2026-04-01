import { Routes } from "@angular/router";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";
import { ApiListFormComponent } from "./api-list-form/api-list-form.component";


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
    }
]