import { Component, ViewChild, ViewContainerRef, AfterViewInit } from '@angular/core';
import { CnTrackingComponent } from '../cn-tracking/cn-tracking.component';

@Component({
  selector: 'app-order-visibility',
  standalone: true,
  imports: [],
  templateUrl: './order-visibility.component.html',
  styleUrl: './order-visibility.component.scss'
})
export class OrderVisibilityComponent implements AfterViewInit {
  @ViewChild('dynamicContainer', { read: ViewContainerRef, static: true })
  dynamicContainer!: ViewContainerRef;

  ngAfterViewInit() {
    this.dynamicContainer.clear();
    this.dynamicContainer.createComponent(CnTrackingComponent);
  }
}
