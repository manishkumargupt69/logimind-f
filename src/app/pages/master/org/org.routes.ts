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

export const ORG_ROUTES: Routes = [
    {
        path: '',
        component: OrgComponent,
        children: [
            { 
                path: 'user', 
                data: { breadcrumb: 'User' }, 
                component: UserComponent
            },
            { 
                path: 'user/user-form', 
                data: { breadcrumb: 'User Form' }, 
                component: MasterFormComponent
            },
            { 
                path: 'company', 
                data: { breadcrumb: 'Company' }, 
                component: CompanyComponent
            },
            { 
                path: 'company/company-form', 
                data: { breadcrumb: 'Company Form' }, 
                component: MasterFormComponent
            },
            { 
                path: 'role', 
                data: { breadcrumb: 'Role' }, 
                component: RoleComponent
            },
            { 
                path: 'role/role-form', 
                data: { breadcrumb: 'Role Form' }, 
                component: MasterFormComponent
            },
            { 
                path: 'user-role', 
                data: { breadcrumb: 'User-Role' }, 
                component: UserRoleComponent
            },
            { 
                path: 'user-role/user-role-form', 
                data: { breadcrumb: 'User-Role Form' }, 
                component: MasterFormComponent
            },
            { 
                path: 'role-component', 
                data: { breadcrumb: 'Role-Component' }, 
                component: RoleComponentComponent
            },
            { 
                path: 'role-component/role-component-form', 
                data: { breadcrumb: 'Role-Component Form' }, 
                component: MasterFormComponent
            },
            { 
                path: 'component', 
                data: { breadcrumb: 'Component' }, 
                component: ComponentComponent
            },
            { 
                path: 'component/component-form', 
                data: { breadcrumb: 'Component Form' }, 
                component: MasterFormComponent
            }
        ]
    }
]