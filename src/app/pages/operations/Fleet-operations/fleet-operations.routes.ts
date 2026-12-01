import { Routes } from '@angular/router';
import { FormAccessGuard } from '@/shared/guards/form-access.guard';

export const FLEET_OPERATIONS_ROUTES: Routes = [
    {
        path: 'advance-vehicle-hire/form',
        loadComponent: () => import('./advance-vehicle-hire/advance-vehicle-hire-form/advance-vehicle-hire-form.component').then((c) => c.AdvanceVehicleHireFormComponent),
        data: { breadcrumb: 'Advance Vehicle Hire Form' }
    },
    {
        path: 'advance-vehicle-hire',
        loadComponent: () => import('./advance-vehicle-hire/advance-vehicle-hire-list/advance-vehicle-hire-list.component').then((c) => c.AdvanceVehicleHireListComponent),
        data: { breadcrumb: 'Advance Vehicle Hire' }
    },
    {
        path: 'balance-vehicle-hire/form',
        loadComponent: () => import('./balance-vehicle-hire/balance-vehicle-hire-form/balance-vehicle-hire-form.component').then((c) => c.BalanceVehicleHireFormComponent),
        data: { breadcrumb: 'Balance Vehicle Hire Form' }
    },
    {
        path: 'balance-vehicle-hire',
        loadComponent: () => import('./balance-vehicle-hire/balance-vehicle-hire-list/balance-vehicle-hire-list.component').then((c) => c.BalanceVehicleHireListComponent),
        data: { breadcrumb: 'Balance Vehicle Hire' }
    },
    {
        path: 'trip-advance-request/form',
        loadComponent: () => import('./Trip-Advance-Request/trip-advance-request-form/trip-advance-request-form.component').then((c) => c.TripAdvanceRequestFormComponent),
        data: { breadcrumb: 'Trip Advance Request' }
    },
    {
        path: 'trip-advance-request/disburse-advance-request',
        loadComponent: () => import('./Trip-Advance-Request/disburse-advance-request-list/disburse-advance-request-list.component').then((c) => c.DisburseAdvanceRequestListComponent),
        data: { breadcrumb: 'Trip Advance Request' }
    },
    {
        path: 'trip-advance-request/disperse-advance-request',
        loadComponent: () => import('./Trip-Advance-Request/disburse-advance-request-list/disburse-advance-request-list.component').then((c) => c.DisburseAdvanceRequestListComponent)
    },
    {
        path: 'trip-advance-request/disburse-view',
        loadComponent: () => import('./Trip-Advance-Request/disburse-advance-request-view/disburse-advance-request-view.component').then((c) => c.DisburseAdvanceRequestViewComponent)
    },
    {
        path: 'trip-advance-request',
        loadComponent: () => import('./Trip-Advance-Request/trip-advance-request-list.component').then((c) => c.TripAdvanceRequestListComponent),
        pathMatch: 'full'
    },
    {
        path: 'trip-expenses',
        data: { breadcrumb: 'Trip Expenses' },
        loadComponent: () => import('./trip-expenses/trip-expenses.component').then((c) => c.TripExpensesComponent)
    },
    {
        path: 'trip-expenses/trip-expenses-form',
        data: { breadcrumb: 'Trip Expenses Form' },
        loadComponent: () => import('./trip-expenses/trip-expenses-form/trip-expenses-form.component').then((c) => c.TripExpensesFormComponent)
    },
    {
        path: 'material-against-jobsheet',
        loadChildren: () => import('./material-against-jobsheet/material-against-jobsheet.routes').then((r) => r.MATERIAL_AGAINST_JOBSHEET_ROUTES)
    },
    {
        path: 'trip-budget-assignment',
        loadComponent: () => import('./trip-budget-assignment/trip-budget-assignment.component').then((r) => r.TripBudgetAssignmentComponent)
    },
    {
        path: 'trip-management',
        loadComponent: () => import('./trip-management/trip-management.component').then((r) => r.TripManagementComponent)
    },
    {
        path: 'dashboard',
        data: { breadcrumb: 'Fleet Operation Dashboard' },
        loadComponent: () => import('./fleet-operations-dashboard/fleet-operations-dashboard.component').then((c) => c.FleetOperationsDashboardComponent)
    }
];
