import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of, throwError } from 'rxjs';
import { OnHandComponent } from './on-hand.component';
import { InventoryService, InventoryStockSummaryResponse } from '../inventory.service';
import { ConfigService } from '@/pages/master/config/config.service';
import { IndexedDbStoreService } from '@/core/i18n/indexeddb-store.service';
import { RoleManagementService } from '@/shared/services/role-management.service';

describe('OnHandComponent', () => {
  let component: OnHandComponent;
  let fixture: ComponentFixture<OnHandComponent>;

  const mockSummaryResponse: InventoryStockSummaryResponse = {
    success: true,
    status: 'success',
    message: 'Inventory stock summary fetched successfully',
    data: {
      company: {
        companyId: 'COMP001',
        companyName: 'ABC Logistics'
      },
      currentPage: 1,
      totalPages: 3,
      totalRecords: 72,
      branches: [
        { branchId: 'BR001', branchName: 'Gurgaon', branchCode: 'GGN' },
        { branchId: 'BR002', branchName: 'Delhi', branchCode: 'DEL' }
      ],
      summary: {
        totalItems: 125,
        totalBranches: 5,
        totalStockQty: 12500,
        totalStockValue: 4500000
      },
      itemSummary: [
        {
          itemId: 'ITEM001',
          itemCode: 'TRIM',
          itemName: 'TRIM',
          itemGroupName: 'General',
          itemSubGroupName: 'Cube',
          uom: 'NOS',
          totalStockQty: 100,
          totalStockValue: 45000,
          branches: {
            BR001: { stockQty: 10, stockValue: 4500 },
            BR002: { stockQty: 60, stockValue: 27000 }
          }
        }
      ]
    }
  };

  const mockInventoryService = {
    getOnHandInventoryList: jasmine.createSpy('getOnHandInventoryList').and.returnValue(
      of({ data: { data: [], totalRecords: 0 } })
    ),
    getInventoryStockSummary: jasmine.createSpy('getInventoryStockSummary').and.returnValue(
      of(mockSummaryResponse)
    ),
    downloadReport: jasmine.createSpy('downloadReport').and.returnValue(of({})),
    getInventoryItemByCompany: jasmine.createSpy('getInventoryItemByCompany').and.returnValue(of({}))
  };

  const mockConfigService = {
    getEffectiveSettingByTableName: jasmine.createSpy('getEffectiveSettingByTableName').and.returnValue(
      of({ status: 'success', data: null })
    ),
    saveTableSetting: jasmine.createSpy('saveTableSetting').and.returnValue(of({ status: 'success', data: { id: '1' } }))
  };

  const mockIndexedDbStoreService = {
    getTableSetting: jasmine.createSpy('getTableSetting').and.returnValue(Promise.resolve(null)),
    saveTableSetting: jasmine.createSpy('saveTableSetting').and.returnValue(Promise.resolve()),
    getMeta: jasmine.createSpy('getMeta').and.returnValue(Promise.resolve(null)),
    setMeta: jasmine.createSpy('setMeta').and.returnValue(Promise.resolve()),
    getActiveLanguage: jasmine.createSpy('getActiveLanguage').and.returnValue(Promise.resolve('en')),
    getLanguage: jasmine.createSpy('getLanguage').and.returnValue(Promise.resolve(null)),
    saveLanguage: jasmine.createSpy('saveLanguage').and.returnValue(Promise.resolve()),
    setActiveLanguage: jasmine.createSpy('setActiveLanguage').and.returnValue(Promise.resolve())
  };

  const mockRoleManagementService = {
    getPermissionsForComponent: jasmine.createSpy('getPermissionsForComponent').and.returnValue(['read', 'write'])
  };

  beforeEach(async () => {
    mockInventoryService.getOnHandInventoryList.calls.reset();
    mockInventoryService.getInventoryStockSummary.calls.reset();
    mockInventoryService.getInventoryStockSummary.and.returnValue(of(mockSummaryResponse));

    await TestBed.configureTestingModule({
      imports: [OnHandComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        ConfirmationService,
        MessageService,
        { provide: InventoryService, useValue: mockInventoryService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: IndexedDbStoreService, useValue: mockIndexedDbStoreService },
        { provide: RoleManagementService, useValue: mockRoleManagementService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(OnHandComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and default to list view mode', () => {
    expect(component).toBeTruthy();
    expect(component.viewMode()).toBe('list');
    expect(mockInventoryService.getOnHandInventoryList).toHaveBeenCalledTimes(1);
    expect(mockInventoryService.getInventoryStockSummary).not.toHaveBeenCalled();

    const actionsBarToggle = fixture.nativeElement.querySelector('.master-list-actions-bar .on-hand-view-box .on-hand-view-toggle');
    expect(actionsBarToggle).toBeTruthy();
  });

  it('should fetch stock summary with expected payload when switching to company view', () => {
    component.onViewModeChange('company');
    fixture.detectChanges();

    expect(component.viewMode()).toBe('company');
    expect(mockInventoryService.getInventoryStockSummary).toHaveBeenCalledWith({
      page: 1,
      limit: 25,
      sortBy: 'item.nameCode',
      sortOrder: 'asc',
      filters: {}
    });
    expect(component.summaryItems().length).toBe(1);
    expect(component.summaryTotalRecords()).toBe(72);
    expect(component.companyColumns().map((col) => col.key)).toEqual([
      'itemCode',
      'itemName',
      'itemGroupName',
      'itemSubGroupName',
      'uom',
      'totalStockQty',
      'totalStockValue'
    ]);
    expect(component.companyColumns().every((col) => !col.frozen)).toBeTrue();

    const bottomBar = fixture.nativeElement.querySelector('.sft-paginator-wrapper');
    expect(bottomBar).toBeTruthy();
    expect(bottomBar.querySelector('.sft-download-btn')).toBeTruthy();
    expect(bottomBar.querySelector('p-paginator')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('.on-hand-topbar .summary-chip').length).toBe(3);
  });

  it('should build dynamic branch columns and resolve branch qty/value row-wise in branch view', () => {
    component.onViewModeChange('branch');
    fixture.detectChanges();

    expect(component.viewMode()).toBe('branch');
    const branchCols = component.branchColumns();
    expect(branchCols.find((col) => col.key === 'itemCode')?.frozen).toBeTrue();
    expect(branchCols.find((col) => col.key === 'itemName')?.frozen).toBeTrue();
    expect(branchCols.find((col) => col.key === 'itemGroupName')?.frozen).toBeFalsy();
    expect(branchCols.find((col) => col.key === 'branch_BR001')?.frozen).toBeFalsy();

    // Delhi (qty 60) should be ordered before Gurgaon (qty 10)
    const dynamicKeys = branchCols.filter((col) => col.key.startsWith('branch_')).map((col) => col.key);
    expect(dynamicKeys).toEqual(['branch_BR002', 'branch_BR001']);

    const bottomBar = fixture.nativeElement.querySelector('.sft-paginator-wrapper');
    expect(bottomBar).toBeTruthy();
    expect(bottomBar.querySelector('.sft-download-btn')).toBeTruthy();
    expect(bottomBar.querySelector('p-paginator')).toBeTruthy();
    expect(fixture.nativeElement.querySelectorAll('th.sft-th--frozen-left').length).toBe(2);
    expect(fixture.nativeElement.querySelector('.on-hand-summary-strip')?.textContent).not.toContain('₹');
    expect(fixture.nativeElement.querySelector('.on-hand-summary-table')?.textContent).not.toContain('₹');

    const summaryChips = fixture.nativeElement.querySelectorAll('.on-hand-topbar .summary-chip');
    expect(summaryChips.length).toBe(3);
    expect(summaryChips[0].textContent).toContain('Total Items:');
    expect(summaryChips[0].textContent).toContain('125');
    expect(summaryChips[1].textContent).toContain('Total Qty:');
    expect(summaryChips[1].textContent).toContain('12,500');
    expect(summaryChips[2].textContent).toContain('Total Value:');
    expect(summaryChips[2].textContent).toContain('4,500,000.00');

    const gurgaonCol = branchCols.find((col) => col.key === 'branch_BR001');
    const delhiCol = branchCols.find((col) => col.key === 'branch_BR002');
    expect(gurgaonCol?.header).toBe('Gurgaon (GGN)');
    expect(delhiCol?.header).toBe('Delhi (DEL)');

    const row = component.summaryItems()[0];
    expect(component.getBranchMetric(row, 'branch_BR001')).toEqual({ stockQty: 10, stockValue: 4500 });
    expect(component.getBranchMetric(row, 'branch_BR002')).toEqual({ stockQty: 60, stockValue: 27000 });
    expect(component.getBranchMetric(row, 'branch_MISSING')).toBeNull();
    expect(component.branchCellTemplates()['branch_BR001']).toBeDefined();
    expect(component.branchCellTemplates()['branch_BR002']).toBeDefined();
  });

  it('should not re-fetch summary when toggling between company and branch once loaded', () => {
    component.onViewModeChange('company');
    expect(mockInventoryService.getInventoryStockSummary).toHaveBeenCalledTimes(1);

    component.onViewModeChange('branch');
    expect(mockInventoryService.getInventoryStockSummary).toHaveBeenCalledTimes(1);
  });

  it('should request next page when summary paginator changes', () => {
    component.onViewModeChange('company');
    component.onSummaryPageChange({ page: 1, rows: 50 });

    expect(mockInventoryService.getInventoryStockSummary.calls.mostRecent().args[0]).toEqual({
      page: 2,
      limit: 50,
      sortBy: 'item.nameCode',
      sortOrder: 'asc',
      filters: {}
    });
  });

  it('should reset summaryLoading on API error', () => {
    mockInventoryService.getInventoryStockSummary.and.returnValue(throwError(() => new Error('Network error')));

    component.onViewModeChange('company');

    expect(component.summaryLoading()).toBeFalse();
    expect(component.summaryLoaded()).toBeFalse();
  });

  it('should sort branch columns descending by total qty and alphabetically for ties', () => {
    mockInventoryService.getInventoryStockSummary.and.returnValue(
      of({
        ...mockSummaryResponse,
        data: {
          ...mockSummaryResponse.data,
          branches: [
            { branchId: 'BR001', branchName: 'Pune', branchCode: 'PNQ' },
            { branchId: 'BR002', branchName: 'Mumbai', branchCode: 'BOM' },
            { branchId: 'BR003', branchName: 'Delhi', branchCode: 'DEL' },
            { branchId: 'BR004', branchName: 'Ahmedabad', branchCode: 'AMD' }
          ],
          itemSummary: [
            {
              ...mockSummaryResponse.data.itemSummary[0],
              branches: {
                BR001: { stockQty: 0, stockValue: 0 },
                BR002: { stockQty: 50, stockValue: 10000 },
                BR003: { stockQty: 50, stockValue: 12000 },
                BR004: { stockQty: 0, stockValue: 0 }
              }
            }
          ]
        }
      })
    );

    component.onViewModeChange('branch');

    expect(component.summaryBranches().map((branch) => branch.branchName)).toEqual([
      'Delhi',
      'Mumbai',
      'Ahmedabad',
      'Pune'
    ]);
  });
});
