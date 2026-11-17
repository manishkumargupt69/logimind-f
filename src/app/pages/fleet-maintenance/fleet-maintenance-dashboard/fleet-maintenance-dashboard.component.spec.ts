import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FleetMaintenanceDashboardComponent } from './fleet-maintenance-dashboard.component';

describe('FleetMaintenanceDashboardComponent', () => {
  let component: FleetMaintenanceDashboardComponent;
  let fixture: ComponentFixture<FleetMaintenanceDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FleetMaintenanceDashboardComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FleetMaintenanceDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
