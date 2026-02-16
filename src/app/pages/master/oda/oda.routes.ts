import { Routes } from "@angular/router";
import { OdaComponent } from "@/pages/master/oda/oda.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";
import { MasterFormComponent } from "@/shared/master-form.component";

export const ODA_ROUTES: Routes = [
    {
        path: 'oda',
        data: { breadcrumb: 'ODA' },
        component: OdaComponent
    },
    {
        path: 'oda/oda-form',
        data: { breadcrumb: 'ODA Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
]