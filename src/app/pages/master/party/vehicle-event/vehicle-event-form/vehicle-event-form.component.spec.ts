import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleEventFormComponent } from './vehicle-event-form.component';

describe('VehicleEventFormComponent', () => {
  let component: VehicleEventFormComponent;
  let fixture: ComponentFixture<VehicleEventFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VehicleEventFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VehicleEventFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
