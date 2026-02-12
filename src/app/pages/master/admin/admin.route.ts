import { Routes } from "@angular/router";
import { DocTypeComponent } from "../document/doc-type/doc-type.component";
import { DocTypeFormComponent } from "../document/doc-type/doc-type-form/doc-type-form.component";
import { VehicleMappingComponent } from "./vehicle-mapping/vehicle-mapping.component";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";


export const ADMIN_ROUTES: Routes = [
    {
        path: 'vehicle-mapping',
        data: { breadcrumb: 'Vehicle Customer Vendor Mapping' },
        component: VehicleMappingComponent
    },
    {
        path: 'vehicle-mapping/vehicle-mapping-form',
        data: { breadcrumb: 'Vehicle Customer Vendor Mapping Form' },
        canActivate: [FormAccessGuard],
        component: MasterFormComponent
    }
]