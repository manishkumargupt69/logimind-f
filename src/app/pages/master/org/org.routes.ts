import { Routes } from "@angular/router";
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const ORG_ROUTES: Routes = [
    {
        path: 'user',
        data: { breadcrumb: 'User Master' },
        loadComponent: () => import('./user/user.component').then((m) => m.UserComponent)
    },
    {
        path: 'user/user-form',
        data: { breadcrumb: 'User Master Form' },
        loadComponent: () => import('./user/user-form/user-form.component').then((m) => m.UserFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'company',
        data: { breadcrumb: 'Company Master' },
        loadComponent: () => import('./company/company.component').then((m) => m.CompanyComponent)
    },
    {
        path: 'company/company-form',
        data: { breadcrumb: 'Company Master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'role',
        data: { breadcrumb: 'Role' },
        loadComponent: () => import('./role/role.component').then((m) => m.RoleComponent)
    },
    {
        path: 'role/role-form',
        data: { breadcrumb: 'Role Master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'tripExecution',
        data: { breadcrumb: 'Trip Execution' },
        loadComponent: () => import('./trip-execution/trip-execution.component').then((m) => m.TripExecutionComponent)
    },
    {
        path: 'trip',
        data: { breadcrumb: 'Trip' },
        loadComponent: () => import('./trip/trip.component').then((m) => m.TripComponent)
    },
    {
        path: 'trip/trip-form',
        data: { breadcrumb: 'trip Master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'user-role/user-role-form',
        data: { breadcrumb: 'User Role Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'role-component',
        data: { breadcrumb: 'Role Component' },
        loadComponent: () => import('./role-component/role-component.component').then((m) => m.RoleComponentComponent)
    },
    {
        path: 'role-component/role-component-form',
        data: { breadcrumb: 'Role Component Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'component',
        data: { breadcrumb: 'Menu Master' },
        loadComponent: () => import('./component/component.component').then((m) => m.ComponentComponent)
    },
    {
        path: 'component/component-form',
        data: { breadcrumb: 'Menu Master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'default-component',
        data: { breadcrumb: 'Default Component' },
        loadComponent: () => import('./default-component/default-component/default-component.component').then((m) => m.DefaultComponentComponent)
    },
    {
        path: 'default-component/default-component-form',
        data: { breadcrumb: 'menu permission Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'user-branch/user-branch-form',
        data: { breadcrumb: 'User Branch Map Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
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
    {
        path: 'item-group',
        data: { breadcrumb: 'Item Group' },
        loadComponent: () => import('./item-group/item-group.component').then((m) => m.ItemGroupComponent)
    },
    {
        path: 'item-group/item-group-form',
        data: { breadcrumb: 'Item Group Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'item-sub-group',
        data: { breadcrumb: 'Item Sub Group' },
        loadComponent: () => import('./item-sub-group/item-sub-group.component').then((m) => m.ItemSubGroupComponent)
    },
    {
        path: 'item-sub-group/item-sub-group-form',
        data: { breadcrumb: 'Item Sub Group Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'department',
        data: { breadcrumb: 'Department Master' },
        loadComponent: () => import('./department/department.component').then((m) => m.DepartmentComponent)
    },
    {
        path: 'department/department-form',
        data: { breadcrumb: 'Department Master Form' },
        loadComponent: () => import('@/shared/master-form.component').then((m) => m.MasterFormComponent),
        canActivate: [FormAccessGuard]
    },
    {
        path: 'work-engine',
        data: { breadcrumb: 'WorkFlow' },
        loadComponent: () => import('./work-engine/work-engine.component').then((m) => m.WorkEngineComponent)
    },
    {
        path: 'work-engine/work-engine-form',
        data: { breadcrumb: 'WorkFlow Form' },
        loadComponent: () => import('./work-engine/work-engine-form/work-engine-form.component').then((m) => m.WorkEngineFormComponent)
    },
    {
        path: 'baytransfer',
        data: { breadcrumb: 'Bay Transfer' },
        loadComponent: () => import('@/pages/operations/hub-management/baytransfer/baytransfer.component').then((m) => m.BayTransferListComponent)
    },
    {
        path: 'baytransfer/baytransfer-form',
        data: { breadcrumb: 'Bay Transfer Form' },
        loadComponent: () => import('@/pages/operations/hub-management/baytransfer/bay-transfer-form.component').then((m) => m.BayTransferFormComponent)
    },
    {
        path: 'work-engine-log',
        data: { breadcrumb: 'WorkFlow Log' },
        loadComponent: () => import('./work-engine-log/work-engine-log.component').then((m) => m.WorkEngineLogComponent)
    },
    {
        path: 'tripsheet',
        data: { breadcrumb: 'TripSheet' },
        loadComponent: () => import('./tripsheet/tripsheet.component').then((m) => m.TripsheetComponent)
    },
    {
        path: 'tripsheet/tripsheet-form',
        data: { breadcrumb: 'TripSheet Form' },
        loadComponent: () => import('./tripsheet/tripsheet-form/tripsheet-form.component').then((m) => m.TripsheetFormComponent)
    },
    {
        path: 'empty-trip',
        data: { breadcrumb: 'Empty Trip' },
        loadComponent: () => import('./empty-trip/empty-trip.component').then((m) => m.EmptyTripComponent)
    },
    {
        path: 'empty-trip/empty-trip-form',
        data: { breadcrumb: 'Empty Trip Form' },
        loadComponent: () => import('./empty-trip/empty-trip-form/empty-trip-form.component').then((m) => m.EmptyTripFormComponent),
    }
];
