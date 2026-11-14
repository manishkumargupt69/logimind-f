import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MechanicJobsReassignComponent } from './mechanic-jobs-reassign.component';

describe('MechanicJobsReassignComponent', () => {
  let component: MechanicJobsReassignComponent;
  let fixture: ComponentFixture<MechanicJobsReassignComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MechanicJobsReassignComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(MechanicJobsReassignComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
