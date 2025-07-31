import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { NetworkComponent } from "./network.component";
import { TransportRouteComponent } from "./transport-route/transport-route.component";
import { ServiceNetworkComponent } from "./service-network/service-network.component";
import { LocationComponent } from "./location/location.component";
import { ShipPointComponent } from "./ship-point/ship-point.component";

export const NETWORK_ROUTES: Routes = [
    {
        path: '',
        component: NetworkComponent,
        children: [
            { path: 'transport-route', data: { breadcrumb: 'Transport-Route' }, component: TransportRouteComponent },
            { path: 'service-network', data: { breadcrumb: 'Service-Network' }, component: ServiceNetworkComponent },
            { path: 'location', data: { breadcrumb: 'Location' }, component: LocationComponent },
            { path: 'ship-point', data: { breadcrumb: 'Ship-Point' }, component: ShipPointComponent }
        ]
    }
]