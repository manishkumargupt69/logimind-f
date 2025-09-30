import { Routes } from "@angular/router";
import { AccountHeadComponent } from "./account-head/account-head.component";
import { MasterFormComponent } from "@/shared/master-form.component";
import { FormAccessGuard } from "@/shared/guards/form-access.guard";
import { AccountGroupComponent } from "./account-group/account-group.component";
import { AccountSubGroupComponent } from "./account-sub-group/account-sub-group.component";
import { AccountComponent } from "./account/account.component";

export const FINANCE_ROUTES: Routes = [
    {
        path: 'account-head',
        data: { breadcrumb: 'Account Head' },
        component: AccountHeadComponent,
    },
    {
        path: 'account-head/account-head-form',
        data: { breadcrumb: 'Account Head Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'account-group',
        data: { breadcrumb: 'Account Group' },
        component: AccountGroupComponent,
    },
    {
        path: 'account-group/account-group-form',
        data: { breadcrumb: 'Account Group Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'account-sub-group',
        data: { breadcrumb: 'Account Sub Group' },
        component: AccountSubGroupComponent,
    },
    {
        path: 'account-sub-group/account-sub-group-form',
        data: { breadcrumb: 'Account Sub Group Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'account',
        data: { breadcrumb: 'Account Ledger' },
        component: AccountComponent,
    },
    {
        path: 'account/account-form',
        data: { breadcrumb: 'Account Ledger Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
];
