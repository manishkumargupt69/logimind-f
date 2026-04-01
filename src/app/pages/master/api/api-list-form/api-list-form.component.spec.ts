import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ApiListFormComponent } from './api-list-form.component';

describe('ApiListFormComponent', () => {
  let component: ApiListFormComponent;
  let fixture: ComponentFixture<ApiListFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ApiListFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ApiListFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
