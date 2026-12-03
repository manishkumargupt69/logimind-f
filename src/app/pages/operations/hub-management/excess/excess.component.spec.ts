import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { HubManagementService } from '../hub.service';
import { ExcessComponent } from './excess.component';

describe('ExcessComponent', () => {
  let component: ExcessComponent;
  let fixture: ComponentFixture<ExcessComponent>;
  let hubServiceSpy: jasmine.SpyObj<HubManagementService>;

  beforeEach(async () => {
    hubServiceSpy = jasmine.createSpyObj<HubManagementService>('HubManagementService', [
      'searchHubCnInvTransactions'
    ]);
    hubServiceSpy.searchHubCnInvTransactions.and.returnValue(
      of({
        data: {
          data: [{ id: '1' }],
          totalRecords: 1
        }
      })
    );

    await TestBed.configureTestingModule({
      imports: [ExcessComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: HubManagementService, useValue: hubServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            queryParams: of({})
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ExcessComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load excess transactions with required filter and include', () => {
    expect(component).toBeTruthy();
    expect(hubServiceSpy.searchHubCnInvTransactions).toHaveBeenCalledWith({
      page: 1,
      limit: 50,
      sortBy: 'eventDate',
      sortOrder: 'desc',
      include: {
        hubCNInvDetail: {
          select: {
            bayNumber: {
              select: {
                type: {
                  select: {
                    codeValue: true
                  }
                }
              }
            }
          }
        }
      },
      filters: {
        hubCNInvDetail: {
          bayNumber: {
            type: {
              codeValue: 'Excess'
            }
          }
        }
      }
    });
    expect(component.rowData().length).toBe(1);
    expect(component.totalItems()).toBe(1);
  });

  it('should preserve fixed excess filter when table payload changes', () => {
    hubServiceSpy.searchHubCnInvTransactions.calls.reset();

    component.onTablePayload({
      page: 2,
      limit: 25,
      search: 'CN456',
      filters: {
        status: 'OPEN'
      }
    });

    expect(hubServiceSpy.searchHubCnInvTransactions).toHaveBeenCalledWith({
      page: 2,
      limit: 25,
      sortBy: 'eventDate',
      sortOrder: 'desc',
      search: { name: 'CN456' },
      include: {
        hubCNInvDetail: {
          select: {
            bayNumber: {
              select: {
                type: {
                  select: {
                    codeValue: true
                  }
                }
              }
            }
          }
        }
      },
      filters: {
        status: 'OPEN',
        hubCNInvDetail: {
          bayNumber: {
            type: {
              codeValue: 'Excess'
            }
          }
        }
      }
    });
  });
});
