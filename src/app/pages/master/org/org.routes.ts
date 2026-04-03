import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { OrgComponent } from "./org.component";
import { UserComponent } from "./user/user.component";
import { CompanyComponent } from "./company/company.component";
import { RoleComponent } from "./role/role.component";
import { UserRoleComponent } from "./user-role/user-role.component";
import { RoleComponentComponent } from "./role-component/role-component.component";
import { ComponentComponent } from "./component/component.component";
import { MasterFormComponent } from '@/shared/master-form.component';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';
import { DefaultComponentComponent } from "./default-component/default-component/default-component.component";
import { UserBranchComponent } from "./user-branch/user-branch/user-branch.component";
import { InstructionComponent } from "./instruction/instruction.component";
import { ItemGroupComponent } from "./item-group/item-group.component";
import { ItemSubGroupComponent } from "./item-sub-group/item-sub-group.component";
import { DepartmentComponent } from "./department/department.component";
import { WorkEngineComponent } from "./work-engine/work-engine.component";
import { WorkEngineFormComponent } from "./work-engine/work-engine-form/work-engine-form.component";
import { BayTransferListComponent } from "@/pages/operations/hub-management/baytransfer/baytransfer.component";
import { BayTransferFormComponent } from "@/pages/operations/hub-management/baytransfer/bay-transfer-form.component";
import { TripComponent } from "./trip/trip.component";
import { WorkEngineLogComponent } from "./work-engine-log/work-engine-log.component";
import { TripsheetComponent } from "./tripsheet/tripsheet.component";
import { TripsheetFormComponent } from "./tripsheet/tripsheet-form/tripsheet-form.component";
import {TripExecutionComponent} from "./trip-execution/trip-execution.component";
import { UserFormComponent } from "./user/user-form/user-form.component";



export const ORG_ROUTES: Routes = [
    {
        path: 'user',
        data: { breadcrumb: 'User Master' },
        component: UserComponent
    },
    {
        path: 'user/user-form',
        data: { breadcrumb: 'User Master Form' },
        component: UserFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'company',
        data: { breadcrumb: 'Company Master' },
        component: CompanyComponent
    },
    {
        path: 'company/company-form',
        data: { breadcrumb: 'Company Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'role',
        data: { breadcrumb: 'Role' },
        component: RoleComponent
    },

    {
        path: 'role/role-form',
        data: { breadcrumb: 'Role Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'tripExecution',
        data: { breadcrumb: 'Trip Execution' },
        component: TripExecutionComponent
    },
    {
        path: 'trip',
        data: { breadcrumb: 'Trip' },
        component: TripComponent
    },
    {
        path: 'trip/trip-form',
        data: { breadcrumb: 'trip Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'user-role',
        data: { breadcrumb: 'User Role' },
        component: UserRoleComponent
    },
    {
        path: 'user-role/user-role-form',
        data: { breadcrumb: 'User Role Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'role-component',
        data: { breadcrumb: 'Role Component' },
        component: RoleComponentComponent
    },
    {
        path: 'role-component/role-component-form',
        data: { breadcrumb: 'Role Component Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'component',
        data: { breadcrumb: 'Menu Master' },
        component: ComponentComponent
    },
    {
        path: 'component/component-form',
        data: { breadcrumb: 'Menu Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'default-component',
        data: { breadcrumb: 'Default Component' },
        component: DefaultComponentComponent
    },
    {
        path: 'default-component/default-component-form',
        data: { breadcrumb: 'menu permission Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'user-branch',
        data: { breadcrumb: 'User Branch' },
        component: UserBranchComponent
    },
    {
        path: 'user-branch/user-branch-form',
        data: { breadcrumb: 'User Branch Map Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'instruction',
        data: { breadcrumb: 'Instruction' },
        component: InstructionComponent
    },
    {
        path: 'instruction/instruction-form',
        data: { breadcrumb: 'Instruction Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'item-group',
        data: { breadcrumb: 'Item Group' },
        component: ItemGroupComponent
    },
    {
        path: 'item-group/item-group-form',
        data: { breadcrumb: 'Item Group Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'item-sub-group',
        data: { breadcrumb: 'Item Sub Group' },
        component: ItemSubGroupComponent
    },
    {
        path: 'item-sub-group/item-sub-group-form',
        data: { breadcrumb: 'Item Sub Group Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'department',
        data: { breadcrumb: 'Department Master' },
        component: DepartmentComponent
    },
    {
        path: 'department/department-form',
        data: { breadcrumb: 'Department Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'work-engine',
        data: { breadcrumb: 'WorkFlow' },
        component: WorkEngineComponent
    },
    {
        path: 'work-engine/work-engine-form',
        data: { breadcrumb: 'WorkFlow Form' },
        component: WorkEngineFormComponent,
        // canActivate: [FormAccessGuard]
    },
    {
        path: 'baytransfer',
        data: { breadcrumb: 'Bay Transfer' },
        component: BayTransferListComponent
    },
    {
        path: 'baytransfer/baytransfer-form',
        data: { breadcrumb: 'Bay Transfer Form' },
        component: BayTransferFormComponent,

    },
    {
        path: 'work-engine-log',
        data: { breadcrumb: 'WorkFlow Log' },
        component: WorkEngineLogComponent
    },
    {
        path: 'tripsheet',
        data: { breadcrumb: 'TripSheet' },
        component: TripsheetComponent
    },
    {
        path: 'tripsheet/tripsheet-form',
        data: { breadcrumb: 'TripSheet Form' },
        component: TripsheetFormComponent
    }
]
