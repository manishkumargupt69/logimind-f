import { Routes } from "@angular/router";
import { ItemComponent } from "./item.component";
import { ArticleComponent } from "./article/article.component";
import { PackingMaterialComponent } from "./packing-material/packing-material.component";
import { OemComponent } from "./oem/oem.component";
import { EquipmentComponent } from "./equipment/equipment.component";
import { ItemsComponent } from "./item/item.component";

export const ITEM_ROUTES: Routes = [
    {
        path: '',
        component: ItemComponent,
        children: [
            { path: 'item', data: { breadcrumb: 'Item' }, component: ItemsComponent },
            { path: 'article', data: { breadcrumb: 'Article' }, component: ArticleComponent },
            { path: 'packing-material', data: { breadcrumb: 'Packing-Material' }, component: PackingMaterialComponent },
            { path: 'oem', data: { breadcrumb: 'Oem' }, component: OemComponent },
            { path: 'equipment', data: { breadcrumb: 'Equipment' }, component: EquipmentComponent }
        ]
    }
]