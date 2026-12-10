import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';

import { PickStnListComponent } from './pick-stn-list.component';
import { PickStnListRecord, StockTransferService } from '../stock-transfer.service';
import { RoleManagementService } from '@/shared/services/role-management.service';

describe('PickStnListComponent', () => {
  let component: PickStnListComponent;
  let fixture: ComponentFixture<PickStnListComponent>;
  let mockStockService: jasmine.SpyObj<StockTransferService>;
  let mockRoleService: jasmine.SpyObj<RoleManagementService>;

  const mockRecord: PickStnListRecord = {
    id: 'stn-1',
    stnNo: 'ISTN-0001',
    stockTransferDate: '2026-12-09 00:00:00',
    pickedAt: '2026-12-09 10:30:00',
    itemGroup: { nameCode: 'Fleet Maintenance (IG013)' },
    fromLocation: { branchName: 'Gurgaon' },
    fromStore: { storeName: 'Dispatch Store' },
    toLocation: { branchName: 'Navi Mumbai' },
    toStore: { storeName: 'Navi Mumbai Warehouse' },
    status: { codeValue: 'Picked' },
    lines: [
      {
        id: 'line-1',
        requestedQty: 2,
        pickedQty: 2,
        uom: 'NOS',
        item: { itemName: 'Battery', nameCode: 'BAT-01', serialNumber: true },
        itemSubGroup: { nameCode: 'Electrical' },
        stockStatus: { nameCode: 'Available' },
        inventoryStatus: { nameCode: 'New' },
        internalStockSerial: []
      }
    ]
  };

  beforeEach(async () => {
    mockStockService = jasmine.createSpyObj<StockTransferService>('StockTransferService', ['getStockTransfers']);
    mockStockService.getStockTransfers.and.returnValue(
      of({
        status: 'success',
        data: {
          data: [mockRecord],
          totalRecords: 1
        }
      })
    );

    mockRoleService = jasmine.createSpyObj<RoleManagementService>('RoleManagementService', [
      'getPermissionsForComponent'
    ]);
    mockRoleService.getPermissionsForComponent.and.returnValue(['read', 'write']);

    await TestBed.configureTestingModule({
      imports: [PickStnListComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        { provide: StockTransferService, useValue: mockStockService },
        { provide: RoleManagementService, useValue: mockRoleService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PickStnListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should load Picked STNs with the expected search payload and include structure', () => {
    expect(component).toBeTruthy();
    expect(mockStockService.getStockTransfers).toHaveBeenCalledWith(
      jasmine.objectContaining({
        page: 1,
        limit: 25,
        sortBy: 'createdAt',
        sortOrder: 'desc',
        filters: jasmine.objectContaining({
          status: {
            codeValue: {
              equals: 'Picked',
              mode: 'insensitive'
            }
          }
        }),
        include: jasmine.objectContaining({
          itemGroup: { select: { nameCode: true } },
          fromStore: { select: { storeName: true } },
          toStore: { select: { storeName: true } },
          fromLocation: { select: { branchName: true } },
          toLocation: { select: { branchName: true } },
          status: { select: { codeValue: true } }
        })
      })
    );
    expect(component.rowData.length).toBe(1);
    expect(component.totalItems).toBe(1);
  });

  it('should navigate to pick-stn/form on addData, editData, and viewData', () => {
    const router = TestBed.inject(Router);
    const navSpy = spyOn(router, 'navigate').and.resolveTo(true);

    component.addData();
    expect(navSpy).toHaveBeenCalledWith(
      ['/inventory/stock-transfer/pick-stn/form'],
      jasmine.objectContaining({
        state: jasmine.objectContaining({
          info: jasmine.objectContaining({
            viewOnly: false
          })
        })
      })
    );

    navSpy.calls.reset();
    component.editData(mockRecord);
    expect(navSpy).toHaveBeenCalledWith(
      ['/inventory/stock-transfer/pick-stn/form'],
      jasmine.objectContaining({
        queryParams: { id: 'stn-1' },
        state: jasmine.objectContaining({
          info: jasmine.objectContaining({
            stnId: 'stn-1',
            stnNo: 'ISTN-0001',
            viewOnly: false
          })
        })
      })
    );

    navSpy.calls.reset();
    component.viewData(mockRecord);
    expect(navSpy).toHaveBeenCalledWith(
      ['/inventory/stock-transfer/pick-stn/form'],
      jasmine.objectContaining({
        queryParams: { id: 'stn-1', viewOnly: 'true' },
        state: jasmine.objectContaining({
          info: jasmine.objectContaining({
            stnId: 'stn-1',
            stnNo: 'ISTN-0001',
            viewOnly: true
          })
        })
      })
    );
  });

  it('should warn when editData is triggered without a selected row', () => {
    const warnSpy = spyOn((component as any).utilityService, 'showWarn');
    component.selectedRow = null;
    component.editData(null);
    expect(warnSpy).toHaveBeenCalled();
  });
});
