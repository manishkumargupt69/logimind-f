import { Component, ViewChild, viewChild, ViewContainerRef } from '@angular/core';
import { CnTrackingComponent } from '../cn-tracking/cn-tracking.component';

@Component({
  selector: 'app-customer-goods-tracking',
  imports: [],
  templateUrl: './customer-goods-tracking.component.html',
  styleUrl: './customer-goods-tracking.component.scss'
})
export class CustomerGoodsTrackingComponent {
@ViewChild('dynamicContainer', { read: ViewContainerRef, static: true })
  dynamicContainer!: ViewContainerRef;

  ngAfterViewInit() {
    this.dynamicContainer.clear();
    this.dynamicContainer.createComponent(CnTrackingComponent);
  } 
}
