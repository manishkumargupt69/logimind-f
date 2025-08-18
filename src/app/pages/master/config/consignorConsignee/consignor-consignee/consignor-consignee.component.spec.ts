import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ConsignorConsigneeComponent } from './consignor-consignee.component';

describe('ConsignorConsigneeComponent', () => {
  let component: ConsignorConsigneeComponent;
  let fixture: ComponentFixture<ConsignorConsigneeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsignorConsigneeComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ConsignorConsigneeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
