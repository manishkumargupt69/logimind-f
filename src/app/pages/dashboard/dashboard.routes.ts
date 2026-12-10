import { inject } from '@angular/core';
import { Routes, Router, CanActivateFn } from '@angular/router';
import { AuthService } from '@/pages/auth/auth.service';

export const vendorDashboardGuard: CanActivateFn = () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    if (authService.isVendor()) {
        return router.createUrlTree(['/dashboards/vendor-dashboard']);
    }
    if (authService.isCustomer()) {
        return router.createUrlTree(['/dashboards/customer-dashboard']);
    }
    return true;
};

export default [
    { path: '', redirectTo: 'analytics', pathMatch: 'full' },
    { path: 'vendor-dashboard', data: { breadcrumb: 'Vendor Dashboard' }, loadComponent: () => import('./analytics/vendor-dashboard/vendor-dashboard.component').then((c) => c.VendorDashboardComponent) },
    { path: 'customer-dashboard', data: { breadcrumb: 'Customer Dashboard' }, loadComponent: () => import('./analytics/customer-dashboard/customer-dashboard.component').then((c) => c.CustomerDashboardComponent) },
    { path: 'analytics', data: { breadcrumb: 'Analytics Dashboard' }, canActivate: [vendorDashboardGuard], loadComponent: () => import('./analytics/dashboardanalytics').then((c) => c.DashboardAnalytics) },
    { path: 'apiLog-dashboard', data: { breadcrumb: 'API Log Dashboard' }, loadChildren: () => import('./api-logs/api-logs.routes').then((m) => m.API_LOG_ROUTES) },
    { path: 'call-analytics-dashboard', data: { breadcrumb: 'Call Analytics Dashboard' }, loadChildren: () => import('./call-analytics/call-analytics.routes').then((m) => m.CALL_ANALYTICS_ROUTES) },
    { path: 'duplicate-image-dashboard', data: { breadcrumb: 'Duplicate Image Dashboard' }, loadComponent: () => import('../operations/duplicate-image-dashboard/duplicate-image-dashboard.component').then((m) => m.DuplicateImageDashboardComponent) },

    { path: 'sales', data: { breadcrumb: 'Sales Dashboard' }, loadComponent: () => import('./sales/dashboardsales').then((c) => c.DashboardSales) },
    { path: 'saas', data: { breadcrumb: 'Saas Dashboard' }, loadComponent: () => import('./saas/dashboardsaas').then((c) => c.DashboardSaas) },
    { path: 'fleet-operation', data: { breadcrumb: 'Fleet Operation Dashboard' }, loadComponent: () => import('../operations/Fleet-operations/fleet-operations-dashboard/fleet-operations-dashboard.component').then((c) => c.FleetOperationsDashboardComponent) },
    { path: 'vehicle-master-dashboard', data: { breadcrumb: 'Vehicle Master Dashboard' }, loadComponent: () => import('./vehicle-master-dashboard/vehicle-master-dashboard.component').then((c) => c.VehicleMasterDashboardComponent) },
    { path: 'vehicle-master', redirectTo: 'vehicle-master-dashboard' },
    { path: 'vehicle-performance-dashboard', data: { breadcrumb: 'Vehicle Performance Dashboard' }, loadComponent: () => import('./vehicle-performance-dashboard/vehicle-performance-dashboard.component').then((c) => c.VehiclePerformanceDashboardComponent) },
    { path: 'vehicle-performance', redirectTo: 'vehicle-performance-dashboard' },
    { path: 'driver-dashboard', data: { breadcrumb: 'Driver Dashboard' }, loadComponent: () => import('./driver-dashboard/driver-dashboard.component').then((c) => c.DriverDashboardComponent) },
    { path: 'driver', redirectTo: 'driver-dashboard' },
    { path: 'order-dashboard', data: { breadcrumb: 'Order Dashboard' }, loadComponent: () => import('./order-dashboard/order-dashboard.component').then((c) => c.OrderDashboardComponent) },
    { path: 'orders-dashboard', redirectTo: 'order-dashboard' },
    { path: 'order', redirectTo: 'order-dashboard' }

] as Routes;
