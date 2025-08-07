import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { ClientComponent } from "./client/client.component";
import { MasterFormComponent } from '@/shared/master-form.component';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';
// import { RoleComponentMapComponent } from "./role-component-map/role-component-map.component";

export const CLIENT_ROUTES: Routes = [
    {
        path: 'client', 
        data: { breadcrumb: 'Client' }, 
        component: ClientComponent
    },
    {
        path: 'roleComponentMap', 
        data: { breadcrumb: 'Role Component Map Form' }, 
        // component: RoleComponentMapComponent
    },
    { 
        path: 'client/client-form', 
        data: { breadcrumb: 'Client Form' }, 
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    }
]