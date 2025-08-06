import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RoleComponentMapComponent } from './role-component-map.component';

describe('RoleComponentMapComponent', () => {
  let component: RoleComponentMapComponent;
  let fixture: ComponentFixture<RoleComponentMapComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoleComponentMapComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RoleComponentMapComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
