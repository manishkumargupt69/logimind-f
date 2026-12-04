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
      'searchHubCnInv'
    ]);
    hubServiceSpy.searchHubCnInv.and.returnValue(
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

  it('should create and load hub CN inventory records with excess filter and include', () => {
    expect(component).toBeTruthy();
    expect(component.tableKey).toBe('HUB-INVENTORY');
    expect(hubServiceSpy.searchHubCnInv).toHaveBeenCalledWith({
      page: 1,
      limit: 25,
      filters: {
        transactions: {
          some: {
            activityType: { in: ['excess'] }
          }
        }
      },
      include: {
        transactions: {
          where: {
            activityType: { in: ['excess'] }
          },
          include: {
            bayNumber: {
              include: {
                type: true
              }
            }
          }
        }
      }
    });
    expect(component.rowData().length).toBe(1);
    expect(component.totalItems()).toBe(1);
  });

  it('should preserve fixed excess filter and include when table payload changes', () => {
    hubServiceSpy.searchHubCnInv.calls.reset();

    component.onTablePayload({
      page: 2,
      limit: 25,
      search: 'CN456',
      filters: {
        status: 'OPEN'
      }
    });

    expect(hubServiceSpy.searchHubCnInv).toHaveBeenCalledWith({
      page: 2,
      limit: 25,
      search: { name: 'CN456' },
      filters: {
        status: 'OPEN',
        transactions: {
          some: {
            activityType: { in: ['excess'] }
          }
        }
      },
      include: {
        transactions: {
          where: {
            activityType: { in: ['excess'] }
          },
          include: {
            bayNumber: {
              include: {
                type: true
              }
            }
          }
        }
      }
    });
  });
});
