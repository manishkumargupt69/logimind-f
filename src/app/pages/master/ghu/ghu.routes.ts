import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { GHUComponent } from "./ghu.component";
import { GhuComponent } from "./ghu/ghu.component";
import { CusGHUMapComponent } from "./cus-ghumap/cus-ghumap.component";
import { MasterFormComponent } from '@/shared/master-form.component';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const GHU_ROUTES: Routes = [
    { 
        path: 'ghu', 
        data: { breadcrumb: 'GHU Master' }, 
        component: GhuComponent
    },
    { 
        path: 'ghu/ghu-form', 
        data: { breadcrumb: 'GHU Master Form' }, 
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    { 
        path: 'cus-ghu-map', 
        data: { breadcrumb: 'Cus-Ghu-Map' }, 
        component: CusGHUMapComponent
    },
    { 
        path: 'cus-ghu-map/cus-ghu-map-form', 
        data: { breadcrumb: 'Cus-Ghu-Map Form' }, 
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    }
]