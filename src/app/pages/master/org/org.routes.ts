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
            { path: 'user', component: UserComponent },
            { path: 'company', component: CompanyComponent },
            { path: 'role', component: RoleComponent },
            {path: 'user-role', component: UserRoleComponent},
            {path: 'role-component', component: RoleComponentComponent},
            {path: 'component', component: ComponentComponent}
        ]
    }
]