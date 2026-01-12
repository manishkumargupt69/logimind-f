import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleSubEventFormComponent } from './vehicle-sub-event-form.component';

describe('VehicleSubEventFormComponent', () => {
  let component: VehicleSubEventFormComponent;
  let fixture: ComponentFixture<VehicleSubEventFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VehicleSubEventFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VehicleSubEventFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
