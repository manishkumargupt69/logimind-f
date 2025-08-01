import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { GHUComponent } from "./ghu.component";
import { GhuComponent } from "./ghu/ghu.component";
import { CusGHUMapComponent } from "./cus-ghumap/cus-ghumap.component";
import { MasterFormComponent } from '@/shared/master-form.component';

export const GHU_ROUTES: Routes = [
    {
        path: '',
        component: GHUComponent,
        children: [
            { 
                path: 'ghu', 
                data: { breadcrumb: 'GHU' }, 
                component: GhuComponent
            },
            { 
                path: 'ghu/ghu-form', 
                data: { breadcrumb: 'GHU Form' }, 
                component: MasterFormComponent
            },
            { 
                path: 'cus-ghu-map', 
                data: { breadcrumb: 'Cus-Ghu-Map' }, 
                component: CusGHUMapComponent
            },
            { 
                path: 'cus-ghu-map/cus-ghu-map-form', 
                data: { breadcrumb: 'Cus-Ghu-Map Form' }, 
                component: MasterFormComponent
            }
        ]
    }
]