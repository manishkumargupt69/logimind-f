import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { PickStnLineItemsComponent } from './pick-stn-line-items.component';
import { StockTransferService } from '../stock-transfer.service';

describe('PickStnLineItemsComponent', () => {
  let component: PickStnLineItemsComponent;
  let fixture: ComponentFixture<PickStnLineItemsComponent>;
  let mockStockService: jasmine.SpyObj<StockTransferService>;

  const mockStnDetailsResponse = {
    status: 'success',
    data: {
      data: {
        id: '3c1da413-f22e-4b14-b8ad-672a8cb6d12a',
        stnNo: 'ISTN120003R',
        fromLocationId: 'loc-1',
        toLocationId: 'loc-2',
        fromStoreId: 'store-1',
        toStoreId: 'store-2',
        stockTransferDate: '2026-10-12 00:00:00',
        fromLocation: { id: 'loc-1', branchName: 'Gurgaon', nameCode: 'Gurgaon (GGN)' },
        toLocation: { id: 'loc-2', branchName: 'Navi Mumbai', nameCode: 'Navi Mumbai (3002)' },
        fromStore: { id: 'store-1', storeName: 'Dispatch Store' },
        toStore: { id: 'store-2', storeName: 'Navi Mumbai Warehouse' },
        itemGroup: { id: 'ig-1', nameCode: 'Fleet Maintenance (IG013)' },
        status: { codeValue: 'Submitted' },
        internalStockSerial: [
          { serialNo: 'SN001', itemId: 'item-2', internalStockLineId: 'line-2' },
          { serialNo: 'SN002', itemId: 'item-2', internalStockLineId: 'line-2' },
          { serialNo: 'SN003', itemId: 'item-2', internalStockLineId: 'line-2' }
        ],
        InventoryTransaction: [],
        lines: [
          {
            id: 'line-1',
            istnId: '3c1da413-f22e-4b14-b8ad-672a8cb6d12a',
            itemSubGroupId: 'isg-1',
            itemId: 'item-1',
            requestedQty: 2,
            pickedQty: 0,
            pickRemarks: null,
            availableQty: 5,
            uom: 'NOS',
            stockStatusId: 'ss-1',
            inventoryStatusId: 'is-1',
            stockStatus: { id: 'ss-1', nameCode: 'Available (AVL)' },
            inventoryStatus: { id: 'is-1', nameCode: 'New (NEW)' },
            item: { id: 'item-1', itemName: 'Apms', serialNumber: false },
            itemSubGroup: { id: 'isg-1', nameCode: 'Welding & Body (ISG0022)' }
          },
          {
            id: 'line-2',
            istnId: '3c1da413-f22e-4b14-b8ad-672a8cb6d12a',
            itemSubGroupId: 'isg-2',
            itemId: 'item-2',
            requestedQty: 2,
            pickedQty: 0,
            pickRemarks: null,
            availableQty: 4,
            uom: 'NOS',
            stockStatusId: 'ss-1',
            inventoryStatusId: 'is-1',
            stockStatus: { id: 'ss-1', nameCode: 'Available (AVL)' },
            inventoryStatus: { id: 'is-1', nameCode: 'New (NEW)' },
            item: { id: 'item-2', itemName: 'Battery', serialNumber: true },
            itemSubGroup: { id: 'isg-2', nameCode: 'Electrical' }
          }
        ]
      }
    }
  };

  beforeEach(async () => {
    mockStockService = jasmine.createSpyObj<StockTransferService>(
      'StockTransferService',
      ['detailStockTransfer', 'pickStockTransfer'],
      { stnSearchEndpoint: 'internalStockTransfer/search-internalStockTransfer' }
    );
    mockStockService.detailStockTransfer.and.returnValue(of(mockStnDetailsResponse));
    mockStockService.pickStockTransfer.and.returnValue(of({ status: 'success', message: 'Picked' }));

    await TestBed.configureTestingModule({
      imports: [PickStnLineItemsComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        MessageService,
        { provide: StockTransferService, useValue: mockStockService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PickStnLineItemsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and configure minimal STN dropdown select payload', () => {
    expect(component).toBeTruthy();
    expect(component.showStnDetailsFields).toBeFalse();
    expect(component.stnDropdownPayload).toEqual({
      sortOrder: 'desc',
      sortBy: 'createdAt',
      filters: { status: { codeValue: 'Submitted' } },
      select: { id: true, stnNo: true }
    });
  });

  it('should load STN details into left pending table and enforce no partial pick', () => {
    component.pickStnForm.patchValue({ stnId: '3c1da413-f22e-4b14-b8ad-672a8cb6d12a' });
    component.searchStnDetails();

    expect(component.hasSearched).toBeTrue();
    expect(component.showStnDetailsFields).toBeTrue();
    expect(component.pendingLines.length).toBe(2);
    expect(component.pickedLines.length).toBe(0);
    expect(component.canConfirmPick).toBeFalse();
    expect(component.canPack).toBeFalse();

    // Pick non-serialized item directly
    const nonSerializedRow = component.pendingLines[0];
    nonSerializedRow.pickRemarks = 'Picked from Bin A-12';
    component.onPickSingleRow(nonSerializedRow);

    expect(component.pendingLines.length).toBe(1);
    expect(component.pickedLines.length).toBe(1);
    // Partial pick still blocked until all lines are moved
    expect(component.canConfirmPick).toBeFalse();

    // Serialized item opens serial dialog using STN details serials
    const serializedRow = component.pendingLines[0];
    component.onPickSingleRow(serializedRow);
    expect(component.serialDialogVisible).toBeTrue();
    expect(component.availableSerialOptions.length).toBe(3);

    // Auto-select 2 serials and apply & pick
    component.autoSelectSerials();
    expect(component.tempSelectedSerials).toEqual(['SN001', 'SN002']);
    component.confirmSelectedSerials();

    expect(component.serialDialogVisible).toBeFalse();
    expect(component.pendingLines.length).toBe(0);
    expect(component.pickedLines.length).toBe(2);
    expect(component.canConfirmPick).toBeTrue();

    // Verify submitPickToApi payload format and PACK button enablement
    const fixedDate = new Date(2026, 8, 30, 10, 0, 0);
    component.pickStnForm.patchValue({ pickDate: fixedDate });
    (component as any).submitPickToApi(fixedDate);

    expect(mockStockService.pickStockTransfer).toHaveBeenCalledWith('3c1da413-f22e-4b14-b8ad-672a8cb6d12a', {
      pickDate: '2026-09-30 10:00:00',
      lines: [
        {
          id: 'line-1',
          pickQty: 2,
          pickRemarks: 'Picked from Bin A-12',
          serialNo: []
        },
        {
          id: 'line-2',
          pickQty: 2,
          pickRemarks: '',
          serialNo: ['SN001', 'SN002']
        }
      ]
    });
    expect(component.isPickConfirmed).toBeTrue();
    expect(component.canPack).toBeTrue();
  });

  it('should place already picked lines (pickedQty > 0) into right table and enable PACK', () => {
    const alreadyPickedResponse = {
      status: 'success',
      data: {
        data: {
          ...mockStnDetailsResponse.data.data,
          lines: [
            {
              ...mockStnDetailsResponse.data.data.lines[0],
              pickedQty: 2,
              pickRemarks: 'Bin A-1'
            }
          ]
        }
      }
    };
    mockStockService.detailStockTransfer.and.returnValue(of(alreadyPickedResponse));

    component.pickStnForm.patchValue({ stnId: '3c1da413-f22e-4b14-b8ad-672a8cb6d12a' });
    component.searchStnDetails();

    expect(component.pendingLines.length).toBe(0);
    expect(component.pickedLines.length).toBe(1);
    expect(component.isPickConfirmed).toBeTrue();
    expect(component.canPack).toBeTrue();
  });

  it('should block picking when STN status is not Submitted', () => {
    const draftResponse = {
      status: 'success',
      data: {
        data: {
          ...mockStnDetailsResponse.data.data,
          status: { codeValue: 'Draft' }
        }
      }
    };
    mockStockService.detailStockTransfer.and.returnValue(of(draftResponse));

    component.pickStnForm.patchValue({ stnId: '3c1da413-f22e-4b14-b8ad-672a8cb6d12a' });
    component.searchStnDetails();

    expect(component.isStnSubmitted).toBeFalse();
    expect(component.canConfirmPick).toBeFalse();
    component.onPickSingleRow(component.pendingLines[0]);
    expect(component.pickedLines.length).toBe(0);
  });

  it('should allow editing pickQty, clamp values above requestedQty, match serial count, and submit edited pickQty', () => {
    component.pickStnForm.patchValue({ stnId: '3c1da413-f22e-4b14-b8ad-672a8cb6d12a' });
    component.searchStnDetails();

    const nonSerializedRow = component.pendingLines[0];
    component.onPickQtyInput({ target: { value: '5' } } as unknown as Event, nonSerializedRow);
    expect(nonSerializedRow.pickQty).toBe(5);
    expect(component.isPickQtyInvalid(nonSerializedRow)).toBeTrue();

    component.validatePickQty(nonSerializedRow);
    expect(nonSerializedRow.pickQty).toBe(2);
    expect(component.isPickQtyInvalid(nonSerializedRow)).toBeFalse();

    component.onPickQtyInput({ target: { value: '1' } } as unknown as Event, nonSerializedRow);
    component.validatePickQty(nonSerializedRow);
    expect(nonSerializedRow.pickQty).toBe(1);

    component.onPickSingleRow(nonSerializedRow);
    expect(component.pickedLines.length).toBe(1);
    expect(component.pickedLines[0].pickQty).toBe(1);

    const serializedRow = component.pendingLines[0];
    component.onPickQtyInput({ target: { value: '1' } } as unknown as Event, serializedRow);
    component.validatePickQty(serializedRow);
    component.onPickSingleRow(serializedRow);
    expect(component.serialDialogVisible).toBeTrue();
    expect(component.activeSerialRequiredQty).toBe(1);

    component.autoSelectSerials();
    expect(component.tempSelectedSerials).toEqual(['SN001']);
    component.confirmSelectedSerials();

    expect(component.pendingLines.length).toBe(0);
    expect(component.pickedLines.length).toBe(2);
    expect(component.pickedLines[1].pickQty).toBe(1);
    expect(component.canConfirmPick).toBeTrue();

    const fixedDate = new Date(2026, 8, 30, 10, 0, 0);
    component.pickStnForm.patchValue({ pickDate: fixedDate });
    (component as any).submitPickToApi(fixedDate);

    expect(mockStockService.pickStockTransfer).toHaveBeenCalledWith('3c1da413-f22e-4b14-b8ad-672a8cb6d12a', {
      pickDate: '2026-09-30 10:00:00',
      lines: [
        {
          id: 'line-1',
          pickQty: 1,
          pickRemarks: '',
          serialNo: []
        },
        {
          id: 'line-2',
          pickQty: 1,
          pickRemarks: '',
          serialNo: ['SN001']
        }
      ]
    });
  });

  it('should open STN with status Picked without warning toast and enable PACK', () => {
    const pickedStatusResponse = {
      status: 'success',
      data: {
        data: {
          ...mockStnDetailsResponse.data.data,
          status: { codeValue: 'Picked' },
          pickedAt: '2026-10-12 11:30:00',
          lines: [
            {
              ...mockStnDetailsResponse.data.data.lines[0],
              pickedQty: 2,
              pickRemarks: 'Bin A-1'
            }
          ]
        }
      }
    };
    mockStockService.detailStockTransfer.and.returnValue(of(pickedStatusResponse));
    const warnSpy = spyOn((component as any).utilityService, 'showWarn');

    component.pickStnForm.patchValue({ stnId: '3c1da413-f22e-4b14-b8ad-672a8cb6d12a' });
    component.searchStnDetails();

    expect(component.isStnSubmitted).toBeFalse();
    expect(component.isStnPicked).toBeTrue();
    expect(component.isPickConfirmed).toBeTrue();
    expect(component.canConfirmPick).toBeFalse();
    expect(component.canPack).toBeTrue();
    expect(component.pickedLines.length).toBe(1);
    expect(component.pendingLines.length).toBe(0);
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('should show only selected and STN details serials in Select Serials dialog without calling on-hand API', () => {
    const submitTxnSerialResponse = {
      status: 'success',
      data: {
        data: {
          ...mockStnDetailsResponse.data.data,
          internalStockSerial: [],
          InventoryTransaction: [
            {
              docType: 'ISTN-SUBMIT',
              inventoryTransactionSerial: [{ serialNo: 'SUB-01' }, { serialNo: 'SUB-02' }]
            }
          ]
        }
      }
    };
    mockStockService.detailStockTransfer.and.returnValue(of(submitTxnSerialResponse));

    component.pickStnForm.patchValue({ stnId: '3c1da413-f22e-4b14-b8ad-672a8cb6d12a' });
    component.searchStnDetails();

    const serializedRow = component.pendingLines[1];
    serializedRow.serialNo = ['MANUAL-SELECTED'];
    component.openSerialDialog(serializedRow);

    expect(component.serialDialogVisible).toBeTrue();
    expect(component.tempSelectedSerials).toEqual(['MANUAL-SELECTED']);
    expect(component.availableSerialOptions.map(s => s.serialNo)).toEqual([
      'MANUAL-SELECTED',
      'SUB-01',
      'SUB-02'
    ]);

    component.onStnSelect(null);
    expect(component.showStnDetailsFields).toBeFalse();
  });

  it('should update URL id query parameter when STN selection changes or is cleared', async () => {
    const router = TestBed.inject(Router);
    const navSpy = spyOn(router, 'navigate').and.callThrough();

    const newStnId = '52dcb6c6-6da7-47e9-be8b-835526e848c7';
    component.pickStnForm.patchValue({ stnId: newStnId });
    component.onStnSelect({ id: newStnId, stnNo: 'ISTN-52D' });

    expect(navSpy).toHaveBeenCalledWith([], jasmine.objectContaining({
      queryParams: { id: newStnId },
      queryParamsHandling: 'merge',
      replaceUrl: true
    }));

    await fixture.whenStable();
    navSpy.calls.reset();

    component.pickStnForm.patchValue({ stnId: '' });
    component.onStnSelect(null);

    expect(navSpy).toHaveBeenCalledWith([], jasmine.objectContaining({
      queryParams: { id: null },
      queryParamsHandling: 'merge',
      replaceUrl: true
    }));
  });

  it('should default returnUrl to /inventory/stock-transfer/pick-stn and enforce viewOnly mode', () => {
    expect(component.returnUrl).toBe('/inventory/stock-transfer/pick-stn');

    const router = TestBed.inject(Router);
    const navByUrlSpy = spyOn(router, 'navigateByUrl').and.resolveTo(true);
    component.onBack();
    expect(navByUrlSpy).toHaveBeenCalledWith('/inventory/stock-transfer/pick-stn');

    component.isViewOnly = true;
    component.pickStnForm.patchValue({ stnId: '3c1da413-f22e-4b14-b8ad-672a8cb6d12a' });
    component.searchStnDetails();

    expect(component.canConfirmPick).toBeFalse();
    expect(component.canPack).toBeFalse();
    component.onPickSingleRow(component.pendingLines[0]);
    expect(component.pickedLines.length).toBe(0);

    component.openSerialDialog(component.pendingLines[1], false);
    expect(component.serialDialogReadOnly).toBeTrue();
  });
});
