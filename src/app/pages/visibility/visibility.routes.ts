import { Routes } from '@angular/router';

export const VISIBILITY_ROUTES: Routes = [
  {
    path: 'cn-tracking',
    data: { breadcrumb: 'CN Tracking' },
    loadComponent: () => import('./cn-tracking/cn-tracking.component').then((m) => m.CnTrackingComponent)
  },
  {
    path: 'order',
    data: { breadcrumb: 'Order Visibility' },
    loadComponent: () => import('./order-visibility/order-visibility.component').then((m) => m.OrderVisibilityComponent)
  },
  {
    path: 'vehicle-visibility',
    data: { breadcrumb: 'Vehicle Visibility' },
    loadComponent: () => import('./vehicle-visibility/vehicle-visibility.component').then((m) => m.VehicleVisibilityComponent)
  },
  {
    path: 'trip-visibility',
    data: { breadcrumb: 'Trip Visibility' },
    loadComponent: () => import('./trip-visibility/trip-visibility.component').then((m) => m.TripVisibilityComponent)
  },
  {
    path: 'customer-goods-tracking',
    data: { breadcrumb: 'Customer Goods Tracking' },
    loadComponent: () => import('./customer-goods-tracking/customer-goods-tracking.component').then((m) => m.CustomerGoodsTrackingComponent)
  }
];
