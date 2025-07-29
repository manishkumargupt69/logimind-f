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


export const CONFIG_ROUTES: Routes = [
    {
        path: '',
        component: ConfigComponent,
        children: [
            { path: 'language', component: LanguageComponent },
            { path: 'financial-year', component: FinancialYearComponent },
            { path: 'process-level', component: ProcessLevelComponent },
            { path: 'system-level', component: SystemLevelComponent },
            { path: 'job', component: JobComponent },
            {path: 'access-management', component: AccessManagementComponent},
            {path: 'access-management-table', component: AccessManagementTableComponent}

        ]
    }
]