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
            { path: 'item', component: ItemsComponent },
            { path: 'article', component: ArticleComponent },
            { path: 'packing-material', component: PackingMaterialComponent },
            { path: 'oem', component: OemComponent },
            { path: 'equipment', component: EquipmentComponent }
        ]
    }
]