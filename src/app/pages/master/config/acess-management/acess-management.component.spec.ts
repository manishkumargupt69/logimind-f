import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AcessManagementComponent } from './acess-management.component';

describe('AcessManagementComponent', () => {
  let component: AcessManagementComponent;
  let fixture: ComponentFixture<AcessManagementComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AcessManagementComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AcessManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
