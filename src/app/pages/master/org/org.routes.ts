import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { OrgComponent } from "./org.component";
import { UserComponent } from "./user/user.component";
import { CompanyComponent } from "./company/company.component";
import { RoleComponent } from "./role/role.component";
import { UserRoleComponent } from "./user-role/user-role.component";
import { RoleComponentComponent } from "./role-component/role-component.component";
import { ComponentComponent } from "./component/component.component";

export const ORG_ROUTES: Routes = [
    {
        path: '',
        component: OrgComponent,
        children: [
            { path: 'user', data: { breadcrumb: 'User' }, component: UserComponent },
            { path: 'company', data: { breadcrumb: 'Company' }, component: CompanyComponent },
            { path: 'role', data: { breadcrumb: 'Role' }, component: RoleComponent },
            { path: 'user-role', data: { breadcrumb: 'User-Role' }, component: UserRoleComponent },
            { path: 'role-component', data: { breadcrumb: 'Role-Component' }, component: RoleComponentComponent },
            { path: 'component', data: { breadcrumb: 'Component' }, component: ComponentComponent }
        ]
    }
]