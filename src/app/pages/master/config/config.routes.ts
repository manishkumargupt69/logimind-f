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
import { MasterFormComponent } from '@/shared/master-form.component';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';
import { NotificationComponent } from "./notification/notification.component";
import { AuditChangeLogComponent } from "./audit-change-log/audit-change-log.component";
import { StationaryComponent } from "./stationary/stationary.component";
import { ConsignorConsigneeComponent } from "./consignorConsignee/consignor-consignee/consignor-consignee.component";
import { MaterialComponent } from "./material/material.component";
import { ServiceMasterComponent } from "./service-master/service-master.component";
import { ServiceJobMappingComponent } from "./service-job-mapping/service-job-mapping.component";
import { ServiceMasterFormComponent } from "./service-master/service-master-form/service-master-form.component";
import { JobMasterFormComponent } from "./job/job-master-form/job-master-form.component";
import { ServiceEditComponent } from './service-master/service-edit.component';
import { JobMasterEditComponent } from './job/job-master-edit/job-master-edit.component';
import { EmployeeComponent } from "./employee/employee.component";
import { ChangeLogConfigurationComponent } from "./change-log-configuration/change-log-configuration.component";
import { CarrierComponent } from "./carrier/carrier.component";
import { ScheduleComponent } from "./schedule/schedule.component";
import { ActivityComponent } from "./activity/activity.component";
import { ChargeHierarchyComponent } from "./charge-hierarchy/charge-hierarchy.component";
import { RoleBasedDataSecurityComponent } from "./role-based-data-security/role-based-data-security.component";
import { TransactionComponent } from "./transaction/transaction.component";
import { MasterConfigsComponent } from "./master-configs/master-configs.component";
import { FaceLogComponent } from "./face-log/face-log.component";
import { FaceLogFormComponent } from "./face-log/face-log-form/face-log-form.component";
import { ProcessLevelFormComponent } from "./process-level/process-level-form/process-level-form.component";

export const CONFIG_ROUTES: Routes = [
    {
        path: 'master-configs',
        data: { breadcrumb: 'Master Configs' },
        component: MasterConfigsComponent,
    },
    {
        path: 'service-job-map',
        data: { breadcrumb: 'Service Job Mapping' },
        component: ServiceJobMappingComponent
    },
    {
        path: 'service-job-map/form',
        data: { breadcrumb: 'Service Job Mapping Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'language',
        data: { breadcrumb: 'Language' },
        component: LanguageComponent,
    },
    {
        path: 'language/language-form',
        data: { breadcrumb: 'Language Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'financial-year',
        data: { breadcrumb: 'Financial-Year' },
        component: FinancialYearComponent
    },
    {
        path: 'financial-year/financial-year-form',
        data: { breadcrumb: 'Financial-Year Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'process-level',
        data: { breadcrumb: 'Process Parameters' },
        component: ProcessLevelComponent
    },
    {
        path: 'master-configs/process-level-form',
        data: { breadcrumb: 'Process Parameters Form' },
        component: ProcessLevelFormComponent,
     },
    {
        path: 'role-based-data-security',
        data: { breadcrumb: 'Role Base Data Security' },
        component: RoleBasedDataSecurityComponent
    },
    {
        path: 'role-based-data-security/role-based-data-security-form',
        data: { breadcrumb: 'Role Base Data Security Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'activity',
        data: { breadcrumb: 'Activity Master' },
        component: ActivityComponent
    },
    {
        path: 'activity/activity-form',
        data: { breadcrumb: 'Activity Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'system-level',
        data: { breadcrumb: 'System Parameters' },
        component: SystemLevelComponent
    },
    {
        path: 'system-level/system-level-form',
        data: { breadcrumb: 'System Parameters Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'job',
        data: { breadcrumb: 'Job' },
        component: JobComponent
    },
    {
        path: 'job/job-form',
        data: { breadcrumb: 'Job Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'job/job-master-edit',
        data: { breadcrumb: 'Job/Activity Master Form' },
        component: JobMasterEditComponent
    },
    {
        path: 'access-management',
        data: { breadcrumb: 'Access-Management' },
        component: AccessManagementComponent
    },
    {
        path: 'access-management/access-management-form',
        data: { breadcrumb: 'Access-Management Form' },
        component: AccessManagementComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'access-management-table',
        data: { breadcrumb: 'Access-Management-Table' },
        component: AccessManagementTableComponent
    },
    {
        path: 'access-management-table/access-management-table-form',
        data: { breadcrumb: 'Access-Management-Table Form' },
        component: AccessManagementComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'audit-change-log',
        data: { breadcrumb: 'Audit Change Log' },
        component: AuditChangeLogComponent
    },
    {
        path: 'notification',
        data: { breadcrumb: 'Notification' },
        component: NotificationComponent
    },
    {
        path: 'stationary',
        data: { breadcrumb: 'Stationary' },
        component: StationaryComponent
    },
    {
        path: 'stationary/stationary-form',
        data: { breadcrumb: 'stationary Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'consignor-consignee',
        data: { breadcrumb: 'Consignor-Consignee' },
        component: ConsignorConsigneeComponent
    },
    {
        path: 'consignor-consignee/consignor-consignee-form',
        data: { breadcrumb: 'consignor-consignee Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'material',
        data: { breadcrumb: 'Customer Material' },
        component: MaterialComponent
    },
    {
        path: 'material/material-form',
        data: { breadcrumb: 'Customer Material Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'service',
        data: { breadcrumb: 'Service' },
        component: ServiceMasterComponent
    },
    // {
    //     path: 'service/service-form',
    //     data: { breadcrumb: 'service Form' },
    //     component: MasterFormComponent,
    //     canActivate: [FormAccessGuard]
    // },
    {
        path: 'servicejobmap',
        data: { breadcrumb: 'Service-Job-Map' },
        component: ServiceJobMappingComponent
    },
    {
        path: 'servicejobmap/servicejobmapservice-form',
        data: { breadcrumb: 'service Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'service/service-master-form',
        data: { breadcrumb: 'Service/Sub Service Master Form' },
        component: ServiceMasterFormComponent
    },
    {
        path: 'job/job-master-form',
        data: { breadcrumb: 'Job/Activity Master Form' },
        component: JobMasterFormComponent
    },
    {
        path: 'service/service-edit',
        data: { breadcrumb: 'Service/Sub Service Master Form' },
        component: ServiceEditComponent
    },
    {
        path: 'employee',
        data: { breadcrumb: 'Employee Master' },
        component: EmployeeComponent,
    },
    {
        path: 'employee/employee-form',
        data: { breadcrumb: 'Employee Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'change-log-configuration',
        data: { breadcrumb: 'Change Log Configuration' },
        component: ChangeLogConfigurationComponent
    },
    {
        path: 'carrier',
        data: { breadcrumb: 'Carrier Master' },
        component: CarrierComponent
    },
    {
        path: 'carrier/carrier-form',
        data: { breadcrumb: 'Carrier Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'schedule',
        data: { breadcrumb: 'Schedule Master' },
        component: ScheduleComponent
    },
    {
        path: 'schedule/schedule-form',
        data: { breadcrumb: 'Schedule Master Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'charge-hierarchy',
        data: { breadcrumb: 'Charge Hierarchy' },
        component: ChargeHierarchyComponent
    },
    {
        path: 'transaction',
        data: { breadcrumb: 'Transaction Configuration' },
        component: TransactionComponent
    },
    {
        path: 'transaction/transaction-form',
        data: { breadcrumb: 'Transaction Configuration Form' },
        component: MasterFormComponent,
        canActivate: [FormAccessGuard]
    },
    {
        path: 'face-log',
        data: { breadcrumb: 'Face Registration Log' },
        component: FaceLogComponent
    },
    {
        path: 'face-log-form/:id',
        data: { breadcrumb: 'Face Registration Log Form' },
        component: FaceLogFormComponent
    }
]