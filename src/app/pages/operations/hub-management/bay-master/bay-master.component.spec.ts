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

  it('should build payload with proper include structure for search-bayMaster', () => {
    const payload = component.buildPayload();
    expect(payload.include).toEqual({
      branch: {
        select: {
          branchCode: true,
          branchName: true
        }
      },
      restriction: {
        select: {
          codeValue: true
        }
      },
      type: {
        select: {
          codeValue: true
        }
      },
      tempRange: {
        select: {
          codeValue: true
        }
      }
    });
  });
});
