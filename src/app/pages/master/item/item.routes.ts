import { Routes } from "@angular/router";
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const ITEM_ROUTES: Routes = [
    {
        path: 'item',
        data: { breadcrumb: 'Item Master' },
        loadComponent: () => import('./item/item.component').then((m) => m.ItemsComponent)
    },
    {
        path: 'item/item-form',
        data: { breadcrumb: 'Item Master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'article',
        data: { breadcrumb: 'Customer Article Master' },
        loadComponent: () => import('./article/article.component').then((m) => m.ArticleComponent)
    },
    {
        path: 'article/article-form',
        data: { breadcrumb: 'Customer Article Master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'oem',
        data: { breadcrumb: 'Oem' },
        loadComponent: () => import('./oem/oem.component').then((m) => m.OemComponent)
    },
    {
        path: 'oem/oem-form',
        data: { breadcrumb: 'Oem Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'equipment',
        data: { breadcrumb: 'Equipment' },
        loadComponent: () => import('./equipment/equipment.component').then((m) => m.EquipmentComponent)
    },
    {
        path: 'equipment/equipment-form',
        data: { breadcrumb: 'Equipment Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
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
        path: 'inventory-transaction',
        data: { breadcrumb: ' Inventory Transaction' },
        loadComponent: () => import('./inventory-transaction/inventory-transaction.component').then((m) => m.InventoryTransactionComponent)
    },
    {
        path: 'onhand-inventory',
        data: { breadcrumb: ' On Hand Inventory Details' },
        loadComponent: () => import('./on-hand/on-hand.component').then((m) => m.OnHandComponent)
    },
    {
        path: 'onhand/onhand-form',
        data: { breadcrumb: 'onHand Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'hsncode',
        data: { breadcrumb: 'HSN Code' },
        loadComponent: () => import('./hsncode/hsncode.component').then((m) => m.HSNCodeComponent)
    },
    {
        path: 'hsncode/hsncode-form',
        data: { breadcrumb: 'HSN Code Form' },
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
    },
    {
        path: 'onHandInventoryDayWise',
        data: { breadcrumb: 'OnHand Inventory Day Wise' },
        loadComponent: () => import('./on-hand-inventory-day-wise/on-hand-inventory-day-wise.component').then((m) => m.OnHandInventoryDayWiseComponent)
    },
    {
        path: 'fixed-asset',
        data: { breadcrumb: 'Fixed Asset' },
        loadComponent: () => import('./fixed-asset/fixed-asset.component').then((m) => m.FixedAssetComponent)
    }
];
