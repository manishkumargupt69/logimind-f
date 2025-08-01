import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { GeneralComponent } from "./general-code.component";
import { GeneralCodeComponent } from "./general-code/general-code.component";
import { MasterFormComponent } from '@/shared/master-form.component';

export const GENERAL_ROUTES: Routes = [
    {
        path: '',
        component: GeneralComponent,
        children: [
            { 
                path: 'general-code', 
                data: { breadcrumb: 'General-Code' }, 
                component: GeneralCodeComponent
            },
            { 
                path: 'general-code/general-code-form', 
                data: { breadcrumb: 'General-Code Form' }, 
                component: MasterFormComponent
            }
        ]
    }
]