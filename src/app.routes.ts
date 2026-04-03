import { Routes } from '@angular/router';
import { AppLayout } from '@/layout/components/app.layout';
import { AuthGuard } from './app/guards/auth.guard';

export const appRoutes: Routes = [
    { path: '', redirectTo: 'auth/login', pathMatch: 'full' },
    { path: 'auth', loadChildren: () => import('@/pages/auth/auth.routes') },
    {
        path: '',
        component: AppLayout,
        children: [
            { path: '', redirectTo: '/dashboards', pathMatch: 'full' },
            {
                path: 'dashboards',
                data: { breadcrumb: 'Analytics Dashboard' },
                loadChildren: () => import('@/pages/dashboard/dashboard.routes'),
                canLoad: [AuthGuard]
            },
            {
                path: 'uikit',
                data: { breadcrumb: 'UI Kit' },
                loadChildren: () => import('@/pages/uikit/uikit.routes'),
                canLoad: [AuthGuard]
            },
            {
                path: 'utility',
                data: { breadcrumb: 'AI Utility' },
                loadChildren: () => import('@/pages/utility/utility.routes').then(m => m.UTILITY_ROUTES),
                canLoad: [AuthGuard]
            },
            {
                path: 'pages',
                data: { breadcrumb: 'Pages' },
                loadChildren: () => import('@/pages/pages.routes'),
                canLoad: [AuthGuard]
            },
            {
                path: 'apps',
                data: { breadcrumb: 'Apps' },
                loadChildren: () => import('./app/apps/apps.routes'),
                canLoad: [AuthGuard]
            },
            {
                path: 'blocks',
                data: { breadcrumb: 'Prime Blocks' },
                loadChildren: () => import('@/pages/blocks/blocks.routes'),
                canLoad: [AuthGuard]
            },
            {
                path: 'profile',
                data: { breadcrumb: 'Profile' },
                loadComponent: () => import('./app/layout/components/profile/profile.component').then(m => m.ProfileComponent)
            },
            {
                path: 'master',
                data: { breadcrumb: 'Master' },
                loadChildren: () => import('@/pages/master/master.routes').then(r => r.MASTER_ROUTES),
                canLoad: [AuthGuard]
            },
            {
                path: 'operations',
                data: { breadcrumb: 'Operations' },
                loadChildren: () => import('@/pages/operations/operations.module').then(m => m.OperationsModule),
                canLoad: [AuthGuard]
            },
            {
                path: 'procurement',
                data: { breadcrumb: 'Procurement' },
                loadChildren: () => import('@/pages/procurement/procurement.routes').then(p => p.PROCUREMENT_ROUTES),
                canLoad: [AuthGuard]
            },
            {
                path: 'gps-data',
                data: { breadcrumb: 'GPS Data' },
                loadChildren: () => import('@/pages/gps-data/gps-data.module').then((m) => m.GpsDataModule),
                canLoad: [AuthGuard]
            },
            {
                path: 'mobile-app',
                data: { breadcrumb: 'Mobile App' },
                loadChildren: () => import('@/pages/mobileApp/mobileApp.routes').then(m => m.MOBILE_APP_ROUTES),
                canLoad: [AuthGuard]
            },
            {
                path: 'visibility',
                data: { breadcrumb: 'Visibility' },
                loadChildren: () => import('@/pages/visibility/visibility.routes').then(m => m.VISIBILITY_ROUTES)
            },

            // ─── Vehicle Tracking ──────────────────────────────────────────────
            {
                path: 'tracking',
                redirectTo: 'gps-data/tracking',
                pathMatch: 'full'
            }
        ]
    },
    {
        path: 'landing',
        loadComponent: () => import('@/pages/landing/landing').then((c) => c.Landing)
    },
    {
        path: 'notfound',
        loadComponent: () => import('@/pages/notfound/notfound').then((c) => c.Notfound)
    },
    { path: '**', redirectTo: '/notfound' }
];
