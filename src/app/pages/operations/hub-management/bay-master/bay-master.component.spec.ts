import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BayMasterComponent } from './bay-master.component';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

describe('BayMasterComponent', () => {
  let component: BayMasterComponent;
  let fixture: ComponentFixture<BayMasterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BayMasterComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({})
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BayMasterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
