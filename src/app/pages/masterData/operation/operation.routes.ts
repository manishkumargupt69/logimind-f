import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const OPERATION_ROUTES: Routes = [
    {
        path: 'instruction',
        data: { breadcrumb: 'Instruction' },
        loadComponent: () => import('./instruction/instruction.component').then((m) => m.InstructionComponent)
    },
    {
        path: 'instruction/instruction-form',
        data: { breadcrumb: 'Instruction Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
];
