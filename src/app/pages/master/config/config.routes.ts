import { Component } from "@angular/core";
import { Routes } from "@angular/router";
import { ConfigComponent } from "./config.component";
import { LanguageComponent } from "./language/language.component";
import { FinancialYearComponent } from "./financial-year/financial-year.component";
import { ProcessLevelComponent } from "./process-level/process-level.component";
import { SystemLevelComponent } from "./system-level/system-level.component";
import { JobComponent } from "./job/job.component";
import { AccessManagementComponent } from "./acess-management/access-management.component";
import { AccessManagementTableComponent } from "./acess-management/access-management-table/access-management-table.component";
import { Breadcrumb } from "primeng/breadcrumb";
import { AuditChangeLogComponent } from "./audit-change-log/audit-change-log.component";
import { NotificationComponent } from "./notification/notification.component";


export const CONFIG_ROUTES: Routes = [
    {
        path: '',
        component: ConfigComponent,
        children: [
            { path: 'language', data: { breadcrumb: 'Language' }, component: LanguageComponent },
            { path: 'financial-year', data: { breadcrumb: 'Financial-Year' }, component: FinancialYearComponent },
            { path: 'process-level', data: { breadcrumb: 'Process-Level' }, component: ProcessLevelComponent },
            { path: 'system-level', data: { breadcrumb: 'System-Level' }, component: SystemLevelComponent },
            { path: 'job', data: { breadcrumb: 'Job' }, component: JobComponent },
            { path: 'access-management', data: { breadcrumb: 'Access-Management' }, component: AccessManagementComponent },
            { path: 'access-management-table', data: { breadcrumb: 'Access-Management-Table' }, component: AccessManagementTableComponent },
            { path: 'audit-change-log', data: { breadcrumb: 'Change Audit Log' }, component: AuditChangeLogComponent },
            { path: 'notification', data: { breadcrumb: 'Notification' }, component: NotificationComponent }
        ]
    }
]