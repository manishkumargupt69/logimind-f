import { AfterViewInit, Component, ViewChild, ViewContainerRef } from '@angular/core';
import { CnTrackingComponent } from '../cn-tracking/cn-tracking.component';

@Component({
  selector: 'app-trip-visibility',
  standalone: true,
   templateUrl: './trip-visibility.component.html',
  styleUrl: './trip-visibility.component.scss'
})
export class TripVisibilityComponent implements AfterViewInit {
  @ViewChild('dynamicContainer', { read: ViewContainerRef, static: true })
  dynamicContainer!: ViewContainerRef;
  ngAfterViewInit() {
    this.dynamicContainer.clear();

    this.dynamicContainer.createComponent(CnTrackingComponent);
  }
}
