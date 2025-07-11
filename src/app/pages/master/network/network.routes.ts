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
            { path: 'transport-route', component: TransportRouteComponent },
            { path: 'service-network', component: ServiceNetworkComponent },
            { path: 'location', component: LocationComponent },
            { path: 'ship-point', component: ShipPointComponent }
        ]
    }
]