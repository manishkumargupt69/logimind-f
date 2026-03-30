import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VehicleVisibilityComponent } from './vehicle-visibility.component';

describe('VehicleVisibilityComponent', () => {
  let component: VehicleVisibilityComponent;
  let fixture: ComponentFixture<VehicleVisibilityComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VehicleVisibilityComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VehicleVisibilityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
