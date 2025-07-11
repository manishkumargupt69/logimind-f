import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PackingMaterialComponent } from './packing-material.component';

describe('PackingMaterialComponent', () => {
  let component: PackingMaterialComponent;
  let fixture: ComponentFixture<PackingMaterialComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PackingMaterialComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PackingMaterialComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
