import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { GHUComponent } from "./ghu.component";
import { GhuComponent } from "./ghu/ghu.component";
import { CusGHUMapComponent } from "./cus-ghumap/cus-ghumap.component";

export const GHU_ROUTES : Routes = [
    {
        path: '',
        component: GHUComponent,
        children : [
            {path: 'ghu' , component: GhuComponent},
            {path: 'cus-ghu-map' , component: CusGHUMapComponent}
        ]
    }
]