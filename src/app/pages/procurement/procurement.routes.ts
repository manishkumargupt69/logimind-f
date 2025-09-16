import { Routes } from "@angular/router";
import { ProcurementComponent } from "./procurement.component";
import { PURCHASING_PROCESS_ROUTES } from "./purchasingprocess/purchasingprocess.routes";

export const PROCUREMENT_ROUTES: Routes = [
    {
        path: '',
        component: ProcurementComponent,
        children: [
          {
            path: 'purchasingprocess',
            data: { breadcrumb: 'Purchasing Process' },
            loadChildren: () => import('./purchasingprocess/purchasingprocess.routes').then(p => p.PURCHASING_PROCESS_ROUTES)
          },
        ]
    }
]