import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BrExecutionPlanComponent } from './br-execution-plan.component';

describe('BrExecutionPlanComponent', () => {
  let component: BrExecutionPlanComponent;
  let fixture: ComponentFixture<BrExecutionPlanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BrExecutionPlanComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BrExecutionPlanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
