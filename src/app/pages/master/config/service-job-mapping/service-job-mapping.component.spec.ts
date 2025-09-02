import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServiceJobMappingComponent } from './service-job-mapping.component';

describe('ServiceJobMappingComponent', () => {
  let component: ServiceJobMappingComponent;
  let fixture: ComponentFixture<ServiceJobMappingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ServiceJobMappingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ServiceJobMappingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
