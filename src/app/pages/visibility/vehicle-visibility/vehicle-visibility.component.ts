import { Component, ViewChild, ViewContainerRef } from '@angular/core';
import { CnTrackingComponent } from '../cn-tracking/cn-tracking.component';

@Component({
  selector: 'app-vehicle-visibility',
  standalone: true,
  imports: [],
  templateUrl: './vehicle-visibility.component.html',
  styleUrl: './vehicle-visibility.component.scss'
})
export class VehicleVisibilityComponent {
@ViewChild('dynamicContainer', { read: ViewContainerRef, static: true })
  dynamicContainer!: ViewContainerRef;

  ngAfterViewInit() {
    this.dynamicContainer.clear();
    this.dynamicContainer.createComponent(CnTrackingComponent);
  }
}
