import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BulkuploadFormComponent } from './bulkupload-form.component';

describe('BulkuploadFormComponent', () => {
  let component: BulkuploadFormComponent;
  let fixture: ComponentFixture<BulkuploadFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BulkuploadFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BulkuploadFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
