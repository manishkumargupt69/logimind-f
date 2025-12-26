import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { NetworkComponent } from "./network.component";
import { TransportRouteComponent } from "./transport-route/transport-route.component";
import { ServiceNetworkComponent } from "./service-network/service-network.component";
import { ShipPointComponent } from "./ship-point/ship-point.component";
import { MasterFormComponent } from '@/shared/master-form.component';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';
import { PrefixComponent } from "./prefix/prefix.component";
import { TransportRouteFormComponent } from "./transport-route/transport-route-form/transport-route-form.component";
import { BranchComponent } from "./branch/branch.component";
import { ServiceNetworkFormComponent } from "./service-network/service-network-form/service-network-form.component";

export const NETWORK_ROUTES: Routes = [
    {
        path: 'route',
        data: { breadcrumb: 'Transport Route' },
        component: TransportRouteComponent
    },
    {
        path: 'transport-route/transport-route-form',
        data: { breadcrumb: 'Transport Route Form' },
        component: TransportRouteFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'service-network',
        data: { breadcrumb: 'Service Network' },
        component: ServiceNetworkComponent
    },
    // {
    //     path: 'service-network/service-network-form',
    //     data: { breadcrumb: 'Service Network Form' },
    //     component: MasterFormComponent,
    //     canActivate: [FormAccessGuard]
    // },
    {
        path: 'service-network/service-network-form',
        data: { breadcrumb: 'Service Network Form' },
        component: ServiceNetworkFormComponent,
    },
    {
        path: 'branch',
        data: { breadcrumb: 'Branch Master' },
        component: BranchComponent
    },
    {
        path: 'branch/branch-form',
        data: { breadcrumb: 'Branch Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'ship-point',
        data: { breadcrumb: 'Ship Point' },
        component: ShipPointComponent
    },
    {
        path: 'ship-point/ship-point-form',
        data: { breadcrumb: 'Ship Point Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'prefix',
        data: { breadcrumb: 'Document Numbering' },
        component: PrefixComponent
    },
    {
        path: 'prefix/prefix-form',
        data: { breadcrumb: 'Document Numbering Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
]