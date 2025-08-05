import { Routes } from "@angular/router";
import { QuickCodeComponent } from "./quick-code/quick-code.component";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";

export const QUICK_ROUTES: Routes = [
    {
        path: 'quick-code',
        data: { breadcrumb: 'Quick Code' },
        component: QuickCodeComponent
    },
    {
        path: 'quick-code/quick-code-form',
        data: { breadcrumb: 'Quick-code Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    }
]