import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { ClientComponent } from "./client/client.component";

export const CLIENT_ROUTES: Routes = [
    {
        path: '',
        component: ClientComponent,
        children: [
            { path: 'client', data: { breadcrumb: 'Client' }, component: ClientComponent }
        ]
    }
]