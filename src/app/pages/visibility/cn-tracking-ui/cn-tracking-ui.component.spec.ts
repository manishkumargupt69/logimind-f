import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CnTrackingUiComponent } from './cn-tracking-ui.component';

describe('CnTrackingUiComponent', () => {
  let component: CnTrackingUiComponent;
  let fixture: ComponentFixture<CnTrackingUiComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CnTrackingUiComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CnTrackingUiComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
