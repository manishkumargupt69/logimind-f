import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BayMasterFormComponent } from './bay-master-form.component';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';

describe('BayMasterFormComponent', () => {
  let component: BayMasterFormComponent;
  let fixture: ComponentFixture<BayMasterFormComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BayMasterFormComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BayMasterFormComponent);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should navigate back using navigateByUrl to returnUrl when returnUrl starts with /operations/hub-management/bay-master', () => {
    const navigateSpy = spyOn(router, 'navigateByUrl');
    component.returnUrl = '/operations/hub-management/bay-master?moduleName=operations&componentName=bay-master';

    component.navigateBack();

    expect(navigateSpy).toHaveBeenCalledWith('/operations/hub-management/bay-master?moduleName=operations&componentName=bay-master');
  });

  it('should navigate back to /operations/hub-management/bay-master when returnUrl is invalid or points elsewhere', () => {
    const navigateSpy = spyOn(router, 'navigateByUrl');
    component.returnUrl = '/some-other-path';

    component.navigateBack();

    expect(navigateSpy).toHaveBeenCalledWith('/operations/hub-management/bay-master');
  });
});
