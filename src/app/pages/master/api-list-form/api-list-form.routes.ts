import { Routes } from "@angular/router";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";
import { ApiListFormComponent } from "./api-list-form.component";

export const API_LIST_ROUTES: Routes = [
    {
        path: 'api-list',
        data: { breadcrumb: 'API List' },
        component: ApiListFormComponent
    }
]