import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const LOG_ROUTES: Routes = [

    {
        path: 'work-flow-log',
        data: { breadcrumb: 'Work Flow Log' },
        loadComponent: () => import('./work-engine-log/work-engine-log.component').then((m) => m.WorkEngineLogComponent)
    }
];
