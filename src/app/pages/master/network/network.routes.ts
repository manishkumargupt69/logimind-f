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

];
