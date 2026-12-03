import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { HubManagementService } from '../hub.service';
import { ShortComponent } from './short.component';

describe('ShortComponent', () => {
  let component: ShortComponent;
  let fixture: ComponentFixture<ShortComponent>;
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
      imports: [ShortComponent],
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

    fixture = TestBed.createComponent(ShortComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load hub CN inventory records with shortage/excess filter and include', () => {
    expect(component).toBeTruthy();
    expect(component.tableKey).toBe('HUB-INVENTORY');
    expect(hubServiceSpy.searchHubCnInv).toHaveBeenCalledWith({
      page: 1,
      limit: 25,
      filters: {
        transactions: {
          some: {
            activityType: { in: ['shortage', 'excess'] }
          }
        }
      },
      include: {
        transactions: {
          where: {
            activityType: { in: ['shortage', 'excess'] }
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

  it('should preserve fixed shortage/excess filter and include when table payload changes', () => {
    hubServiceSpy.searchHubCnInv.calls.reset();

    component.onTablePayload({
      page: 2,
      limit: 25,
      search: 'CN123',
      filters: {
        status: 'OPEN'
      }
    });

    expect(hubServiceSpy.searchHubCnInv).toHaveBeenCalledWith({
      page: 2,
      limit: 25,
      search: { name: 'CN123' },
      filters: {
        status: 'OPEN',
        transactions: {
          some: {
            activityType: { in: ['shortage', 'excess'] }
          }
        }
      },
      include: {
        transactions: {
          where: {
            activityType: { in: ['shortage', 'excess'] }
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
