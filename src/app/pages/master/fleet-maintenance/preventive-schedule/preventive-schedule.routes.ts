import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const PREVENTIVE_SCHEDULE_ROUTES: Routes = [
    {
        path: '',
        data: { breadcrumb: 'Preventive Schedule' },
        loadComponent: () => import('./preventive-schedule.component').then((m) => m.PreventiveScheduleComponent)
    },
    {
        path: 'preventive-schedule-form',
        data: { breadcrumb: 'Preventive Schedule Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    }
];
