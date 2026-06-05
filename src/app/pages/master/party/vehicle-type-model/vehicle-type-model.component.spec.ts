import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleTypeModelComponent } from './vehicle-type-model.component';

describe('VehicleTypeModelComponent', () => {
  let component: VehicleTypeModelComponent;
  let fixture: ComponentFixture<VehicleTypeModelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VehicleTypeModelComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VehicleTypeModelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
