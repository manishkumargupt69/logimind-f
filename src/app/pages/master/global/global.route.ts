import { Routes } from "@angular/router";
import { UomFormComponent } from "./uom/uom-form/uom-form.component";
import { UomComponent } from "./uom/uom.component";

export const GLOBAL_ROUTES: Routes = [
    {
        path: 'uom',
        data: { breadcrumb: 'UOM' },
        component: UomComponent
    },
    {
        path: 'uom/uom-form',
        data: { breadcrumb: 'UOM Form' },
        component: UomFormComponent
    }
]