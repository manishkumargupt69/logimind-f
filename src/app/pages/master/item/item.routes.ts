import { Routes } from "@angular/router";
import { ItemComponent } from "./item.component";
import { ArticleComponent } from "./article/article.component";
import { PackingMaterialComponent } from "./packing-material/packing-material.component";
import { OemComponent } from "./oem/oem.component";
import { EquipmentComponent } from "./equipment/equipment.component";
import { ItemsComponent } from "./item/item.component";
import { MasterFormComponent } from '@/shared/master-form.component';

export const ITEM_ROUTES: Routes = [
    {
        path: '',
        component: ItemComponent,
        children: [
            { 
                path: 'item', 
                data: { breadcrumb: 'Item' }, 
                component: ItemsComponent
            },
            { 
                path: 'item/item-form', 
                data: { breadcrumb: 'Item Form' }, 
                component: MasterFormComponent
            },
            { 
                path: 'article', 
                data: { breadcrumb: 'Article' }, 
                component: ArticleComponent
            },
            { 
                path: 'article/article-form', 
                data: { breadcrumb: 'Article Form' }, 
                component: MasterFormComponent
            },
            { 
                path: 'packing-material', 
                data: { breadcrumb: 'Packing-Material' }, 
                component: PackingMaterialComponent
            },
            { 
                path: 'packing-material/packing-material-form', 
                data: { breadcrumb: 'Packing-Material Form' }, 
                component: MasterFormComponent
            },
            { 
                path: 'oem', 
                data: { breadcrumb: 'Oem' }, 
                component: OemComponent
            },
            { 
                path: 'oem/oem-form', 
                data: { breadcrumb: 'Oem Form' }, 
                component: MasterFormComponent
            },
            { 
                path: 'equipment', 
                data: { breadcrumb: 'Equipment' }, 
                component: EquipmentComponent
            },
            { 
                path: 'equipment/equipment-form', 
                data: { breadcrumb: 'Equipment Form' }, 
                component: MasterFormComponent
            }
        ]
    }
]