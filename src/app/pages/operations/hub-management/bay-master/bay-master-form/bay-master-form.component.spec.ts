import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BayMasterFormComponent } from './bay-master-form.component';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('BayMasterFormComponent', () => {
  let component: BayMasterFormComponent;
  let fixture: ComponentFixture<BayMasterFormComponent>;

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
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
