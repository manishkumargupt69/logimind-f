import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MaterialAgainstJobsheetComponent } from './material-against-jobsheet-complete.component';

describe('MaterialAgainstJobsheetComponent', () => {
  let component: MaterialAgainstJobsheetComponent;
  let fixture: ComponentFixture<MaterialAgainstJobsheetComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MaterialAgainstJobsheetComponent]
    })
      .compileComponents();

    fixture = TestBed.createComponent(MaterialAgainstJobsheetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
