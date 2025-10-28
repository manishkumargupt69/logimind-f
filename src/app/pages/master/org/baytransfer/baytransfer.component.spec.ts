import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BaytransferComponent } from './baytransfer.component';

describe('BaytransferComponent', () => {
  let component: BaytransferComponent;
  let fixture: ComponentFixture<BaytransferComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BaytransferComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BaytransferComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
