import { Routes } from '@angular/router';
import { OrderVisibilityComponent } from './order-visibility/order-visibility.component';
import { VehicleVisibilityComponent } from './vehicle-visibility/vehicle-visibility.component';
import { TripVisibilityComponent } from './trip-visibility/trip-visibility.component';
import { CustomerGoodsTrackingComponent } from './customer-goods-tracking/customer-goods-tracking.component';
import { CnTrackingComponent } from './cn-tracking/cn-tracking.component';

export const VISIBILITY_ROUTES: Routes = [
  {
    path: 'cn-tracking',
    data: { breadcrumb: 'CN Tracking' },
    component: CnTrackingComponent
  },
  {
    path: 'order',
    data: { breadcrumb: 'Order Visibility' },
    component: OrderVisibilityComponent
  },
  {
    path: 'vehicle-visibility',
    data: { breadcrumb: 'Vehicle Visibility' },
    component: VehicleVisibilityComponent
  },
  {
    path: 'trip-visibility',
    data: { breadcrumb: 'Trip Visibility' },
    component: TripVisibilityComponent
  },
  {
    path: 'customer-goods-tracking',
    data: { breadcrumb: 'Customer Goods Tracking' },
    component: CustomerGoodsTrackingComponent
  }
];
