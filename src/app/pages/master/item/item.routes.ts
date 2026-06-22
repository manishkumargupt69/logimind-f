import { Routes } from "@angular/router";
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const ITEM_ROUTES: Routes = [

    {
        path: 'stock-transfer',
        data: { breadcrumb: 'Stock Transfer' },
        loadComponent: () => import('./stock-transfer/stock-transfer.component').then((m) => m.StockTransferComponent)
    },
    {
        path: 'stock-transfer/stock-transfer-form',
        data: { breadcrumb: 'Stock Transfer Form' },
        loadComponent: () => import('./stock-transfer/stock-transfer-form/stock-transfer-form.component').then((m) => m.StockTransferFormComponent)
    },
    {
        path: 'stock-transfer/stock-transfer-receive',
        data: { breadcrumb: 'Stock Transfer Form' },
        loadComponent: () => import('./stock-transfer/stock-transfer-form/stock-transfer-form.component').then((m) => m.StockTransferFormComponent)
    },
    {
        path: 'istn-dispatch',
        data: { breadcrumb: 'Istn Dispatch' },
        loadComponent: () => import('./istn-dispatch/istn-dispatch.component').then((m) => m.IstnDispatchComponent)
    },
    {
        path: 'istn-dispatch/istn-dispatch-form',
        data: { breadcrumb: 'Istn Dispatch Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'istn-receive',
        data: { breadcrumb: 'Istn Receive' },
        loadComponent: () => import('./istn-receive/istn-receive.component').then((m) => m.IstnReceiveComponent)
    },
    {
        path: 'istn-receive/istn-receive-form',
        data: { breadcrumb: 'Istn Receive Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'pending-dispatch',
        data: { breadcrumb: 'Pending Dispatch' },
        loadComponent: () => import('./pending-dispatch/pending-dispatch.component').then((m) => m.PendingDispatchComponent)
    },
    {
        path: 'already-received',
        data: { breadcrumb: 'Already Received' },
        loadComponent: () => import('./already-received/already-received.component').then((m) => m.AlreadyReceivedComponent)
    }
];
