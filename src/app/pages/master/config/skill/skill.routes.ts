import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const SKILL_ROUTES: Routes = [
    {
        path: '',
        data: { breadcrumb: 'SKILL' },
        loadComponent: () => import('./skill.component').then((m) => m.SkillComponent)
    },
    {
        path: 'skill-form',
        data: { breadcrumb: 'Skill Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    }
];
