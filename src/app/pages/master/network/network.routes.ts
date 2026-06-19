import { Routes } from "@angular/router";
import { FormAccessGuard } from '@/shared/guards/form-access.guard';
import { AccessControlGuard } from '@/shared/guards/access-control.guard';

export const NETWORK_ROUTES: Routes = [
    {
        path: 'route',
        data: { breadcrumb: 'Transport Route' },
        loadComponent: () => import('./transport-route/transport-route.component').then((m) => m.TransportRouteComponent)
    },
    {
        path: 'transport-route/transport-route-form',
        data: { breadcrumb: 'Transport Route Form' },
        loadComponent: () => import('./transport-route/transport-route-form/transport-route-form.component').then((m) => m.TransportRouteFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'service-network',
        data: { breadcrumb: 'Service Network' },
        loadComponent: () => import('./service-network/service-network.component').then((m) => m.ServiceNetworkComponent)
    },
    {
        path: 'service-network/service-network-form',
        data: { breadcrumb: 'Service Network Form' },
        loadComponent: () => import('./service-network/service-network-form/service-network-form.component').then((m) => m.ServiceNetworkFormComponent)
    },
    {
        path: 'branch',
        data: { breadcrumb: 'Branch Master' },
        loadComponent: () => import('./branch/branch.component').then((m) => m.BranchComponent)
    },
    {
        path: 'branch/branch-form',
        data: { breadcrumb: 'Branch Master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'ship-point',
        data: { breadcrumb: 'Ship Point' },
        loadComponent: () => import('./ship-point/ship-point.component').then((m) => m.ShipPointComponent),
        canActivate: [AccessControlGuard]
    },
    {
        path: 'ship-point/ship-point-form',
        data: { breadcrumb: 'Ship Point Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'prefix',
        data: { breadcrumb: 'Document Numbering' },
        loadComponent: () => import('./prefix/prefix.component').then((m) => m.PrefixComponent)
    },
    {
        path: 'prefix/prefix-form',
        data: { breadcrumb: 'Document Numbering Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    }
];
