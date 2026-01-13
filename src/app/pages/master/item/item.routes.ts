import { Routes } from "@angular/router";
import { ItemComponent } from "./item.component";
import { ArticleComponent } from "./article/article.component";
import { OemComponent } from "./oem/oem.component";
import { EquipmentComponent } from "./equipment/equipment.component";
import { ItemsComponent } from "./item/item.component";
import { MasterFormComponent } from '@/shared/master-form.component';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';
import { StockTransferComponent } from "./stock-transfer/stock-transfer.component";
import { IstnDispatchComponent } from "./istn-dispatch/istn-dispatch.component";
import { IstnReceiveComponent } from "./istn-receive/istn-receive.component";
import { InventoryTransactionComponent } from "./inventory-transaction/inventory-transaction.component";
import { OnHandComponent } from "./on-hand/on-hand.component";
import { StockTransferFormComponent } from "./stock-transfer/stock-transfer-form/stock-transfer-form.component";
import { HSNCodeComponent } from "./hsncode/hsncode.component";
import { PendingDispatchComponent } from "./pending-dispatch/pending-dispatch.component";
import { AlreadyReceivedComponent } from "./already-received/already-received.component";
import { OnHandInventoryDayWiseComponent } from "./on-hand-inventory-day-wise/on-hand-inventory-day-wise.component";

export const ITEM_ROUTES: Routes = [
    {
        path: 'item',
        data: { breadcrumb: 'Item Master' },
        component: ItemsComponent
    },
    {
        path: 'item/item-form',
        data: { breadcrumb: 'Item Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'article',
        data: { breadcrumb: 'Customer Article Master' },
        component: ArticleComponent
    },
    {
        path: 'article/article-form',
        data: { breadcrumb: 'Customer Article Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'oem',
        data: { breadcrumb: 'Oem' },
        component: OemComponent
    },
    {
        path: 'oem/oem-form',
        data: { breadcrumb: 'Oem Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'equipment',
        data: { breadcrumb: 'Equipment' },
        component: EquipmentComponent
    },
    {
        path: 'equipment/equipment-form',
        data: { breadcrumb: 'Equipment Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'stock-transfer',
        data: { breadcrumb: 'Stock Transfer' },
        component: StockTransferComponent
    },
    {
        path: 'stock-transfer/stock-transfer-form',
        component: StockTransferFormComponent,
        data: { breadcrumb: 'Stock Transfer Form' }
    },
    // {
    //     path: 'stock transfer/stock-transfer-dispatch',
    //     component: StockTransferFormComponent,
    //     data: { breadcrumb: 'Stock Transfer Form' }
    // },
    {
        path: 'stock-transfer/stock-transfer-receive',
        component: StockTransferFormComponent,
        data: { breadcrumb: 'Stock Transfer Form' }
    },
    {
        path: 'istn-dispatch',
        data: { breadcrumb: 'Istn Dispatch' },
        component: IstnDispatchComponent
    },
    {
        path: 'istn-dispatch/istn-dispatch-form',
        data: { breadcrumb: 'Istn Dispatch Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'istn-receive',
        data: { breadcrumb: 'Istn Receive' },
        component: IstnReceiveComponent
    },
    {
        path: 'istn-receive/istn-receive-form',
        data: { breadcrumb: 'Istn Receive Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'inventory-transaction',
        data: { breadcrumb: ' Inventory Transaction' },
        component: InventoryTransactionComponent
    },
    {
        path: 'onhand-inventory',
        data: { breadcrumb: ' On Hand Inventory Details' },
        component: OnHandComponent
    },
    {
        path: 'onhand/onhand-form',
        data: { breadcrumb: 'onHand Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'hsncode',
        data: { breadcrumb: 'HSN Code' },
        component: HSNCodeComponent
    },
    {
        path: 'hsncode/hsncode-form',
        data: { breadcrumb: 'HSN Code Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'pending-dispatch',
        data: { breadcrumb: 'Pending Dispatch' },
        component: PendingDispatchComponent
    },
    {
        path: 'already-received',
        data: { breadcrumb: 'Already Received' },
        component: AlreadyReceivedComponent
    },
    {
        path: 'onHandInventoryDayWise',
        data: { breadcrumb: 'OnHand Inventory Day Wise' },
        component: OnHandInventoryDayWiseComponent
    }
]