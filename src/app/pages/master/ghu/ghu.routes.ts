import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { GHUComponent } from "./ghu.component";
import { GhuComponent } from "./ghu/ghu.component";
import { CusGHUMapComponent } from "./cus-ghumap/cus-ghumap.component";

export const GHU_ROUTES: Routes = [
    {
        path: '',
        component: GHUComponent,
        children: [
            { path: 'ghu', data: { breadcrumb: 'GHU' }, component: GhuComponent },
            { path: 'cus-ghu-map', data: { breadcrumb: 'Cus-Ghu-Map' }, component: CusGHUMapComponent }
        ]
    }
]