import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { NetworkComponent } from "./network.component";

export const NETWORK_ROUTES : Routes = [
    {
        path: '',
        component: NetworkComponent,
        children : [ 
            
        ]
    }
]