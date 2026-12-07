import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { PackStnLineItemsComponent } from './pack-stn-line-items.component';
import { StockTransferService } from '../stock-transfer.service';

describe('PackStnLineItemsComponent', () => {
  let component: PackStnLineItemsComponent;
  let fixture: ComponentFixture<PackStnLineItemsComponent>;
  let mockStockService: jasmine.SpyObj<StockTransferService>;

  const mockPickedStnResponse = {
    status: 'success',
    data: {
      data: {
        id: '52dcb6c6-6da7-47e9-be8b-835526e848c7',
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
        status: { codeValue: 'Picked' },
        internalStockSerial: [
          { serialNo: 'SN001', itemId: 'item-2', internalStockLineId: 'line-2' },
          { serialNo: 'SN002', itemId: 'item-2', internalStockLineId: 'line-2' }
        ],
        InventoryTransaction: [],
        lines: [
          {
            id: '43d0be3e-f2b3-4f96-baa5-f406f33b02fa',
            istnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7',
            itemId: 'item-1',
            requestedQty: 10,
            pickedQty: 10,
            uom: 'NOS',
            stockStatus: { id: 'ss-1', nameCode: 'Available (AVL)' },
            inventoryStatus: { id: 'is-1', nameCode: 'New (NEW)' },
            item: { id: 'item-1', itemName: 'Apms', serialNumber: false },
            itemSubGroup: { id: 'isg-1', nameCode: 'Welding & Body' }
          },
          {
            id: 'line-2',
            istnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7',
            itemId: 'item-2',
            requestedQty: 2,
            pickedQty: 2,
            uom: 'NOS',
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
      ['detailStockTransfer', 'packStockTransfer'],
      {
        stnSearchEndpoint: 'internalStockTransfer/search-internalStockTransfer',
        ghuSearchEndpoint: 'GHU/search-GHU'
      }
    );
    mockStockService.detailStockTransfer.and.returnValue(of(mockPickedStnResponse));
    mockStockService.packStockTransfer.and.returnValue(of({ status: 'success', message: 'Packed' }));

    await TestBed.configureTestingModule({
      imports: [PackStnLineItemsComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        MessageService,
        { provide: StockTransferService, useValue: mockStockService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(PackStnLineItemsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create with hidden dependent fields and minimal STN dropdown payload', () => {
    expect(component).toBeTruthy();
    expect(component.showStnDetailsFields).toBeFalse();
    expect(component.stnDropdownPayload).toEqual({
      sortOrder: 'desc',
      sortBy: 'createdAt',
      filters: { status: { codeValue: 'Picked' } },
      select: { id: true, stnNo: true }
    });
  });

  it('should require ghuSerialNo only when selected GHU is serialized and omit it otherwise', () => {
    component.packStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    component.onPackSingleRow(component.pendingLines[0]);
    expect(component.stagedPackLines.length).toBe(1);
    expect(component.stagedPackLines[0].packedQty).toBe(10);

    // Non-serialized GHU: ghuSerialNo NOT required and NOT sent in payload
    component.onGhuSelect({
      id: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db',
      nameCode: 'Box 1',
      ghuCode: { itemName: 'Box', serialNumber: false }
    });
    component.ghuForm.patchValue({ ghuId: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db', remarks: 'Packed in Box 1' });
    expect(component.isSelectedGhuSerialized).toBeFalse();
    expect(component.canConfirmPack).toBeTrue();

    // Switch to serialized GHU: ghuSerialNo becomes required
    component.onGhuSelect({
      id: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db',
      nameCode: 'Serialized Box',
      ghuCode: { itemName: 'Box', serialNumber: true }
    });
    expect(component.isSelectedGhuSerialized).toBeTrue();
    expect(component.canConfirmPack).toBeFalse();

    component.ghuForm.patchValue({ ghuSerialNo: '102', remarks: 'Packed in Box 1' });
    expect(component.canConfirmPack).toBeTrue();

    (component as any).submitPackToApi();
    expect(mockStockService.packStockTransfer).toHaveBeenCalledWith(
      '52dcb6c6-6da7-47e9-be8b-835526e848c7',
      {
        ghuId: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db',
        ghuSerialNo: '102',
        remarks: 'Packed in Box 1',
        lines: [
          {
            id: '43d0be3e-f2b3-4f96-baa5-f406f33b02fa',
            packedQty: 10
          }
        ]
      }
    );
    expect(component.pendingLines.length).toBe(1);
    expect(component.isPackConfirmed).toBeFalse();
  });

  it('should omit ghuSerialNo in payload for non-serialized GHU and enable Dispatch once all lines packed', () => {
    component.packStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    component.onPackAllReady();
    expect(component.pendingLines.length).toBe(0);
    expect(component.stagedPackLines.length).toBe(2);

    component.onGhuSelect({
      id: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db',
      nameCode: 'Standard Crate',
      ghuCode: { itemName: 'Crate', serialNumber: false }
    });
    component.ghuForm.patchValue({ ghuId: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db', remarks: 'Full Crate' });
    (component as any).submitPackToApi();

    expect(mockStockService.packStockTransfer).toHaveBeenCalledWith(
      '52dcb6c6-6da7-47e9-be8b-835526e848c7',
      {
        ghuId: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db',
        remarks: 'Full Crate',
        lines: [
          { id: '43d0be3e-f2b3-4f96-baa5-f406f33b02fa', packedQty: 10 },
          { id: 'line-2', packedQty: 2 }
        ]
      }
    );
    expect(component.isPackConfirmed).toBeTrue();
    expect(component.canDispatch).toBeTrue();
  });

  it('should load already Packed STN without warning and enable Dispatch', () => {
    const packedResponse = {
      status: 'success',
      data: {
        data: {
          ...mockPickedStnResponse.data.data,
          status: { codeValue: 'Packed' },
          ghuId: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db',
          ghuSerialNo: '102',
          remarks: 'Packed in Box 1',
          ghu: {
            id: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db',
            nameCode: 'Serialized Box',
            ghuCode: { serialNumber: true }
          }
        }
      }
    };
    mockStockService.detailStockTransfer.and.returnValue(of(packedResponse));
    const warnSpy = spyOn((component as any).utilityService, 'showWarn');
    const router = TestBed.inject(Router);
    const navSpy = spyOn(router, 'navigate').and.callThrough();

    component.packStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    expect(component.isStnPacked).toBeTrue();
    expect(component.isPackConfirmed).toBeTrue();
    expect(component.canDispatch).toBeTrue();
    expect(warnSpy).not.toHaveBeenCalled();

    component.onDispatch();
    expect(navSpy).toHaveBeenCalledWith(
      ['/inventory/stock-transfer/dispatch-stn/form'],
      jasmine.objectContaining({
        state: jasmine.objectContaining({
          info: jasmine.objectContaining({ mode: 'dispatch' })
        })
      })
    );
  });

  it('should exclude line items that already have packedQty from the picked items list', () => {
    const partialPackedResponse = {
      status: 'success',
      data: {
        data: {
          ...mockPickedStnResponse.data.data,
          lines: [
            {
              ...mockPickedStnResponse.data.data.lines[0],
              pickedQty: 10,
              packedQty: 4
            },
            {
              ...mockPickedStnResponse.data.data.lines[1],
              pickedQty: 2,
              packedQty: 0
            }
          ]
        }
      }
    };
    mockStockService.detailStockTransfer.and.returnValue(of(partialPackedResponse));

    component.packStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    expect(component.pendingLines.length).toBe(1);
    expect(component.pendingLines[0].id).toBe('line-2');
    expect(component.filteredPendingLines.map(l => l.id)).toEqual(['line-2']);
    expect(component.totalRemainingQty).toBe(2);
  });

  it('should treat STN as Packed and show info message when all line items already have packedQty', () => {
    const allLinesPackedResponse = {
      status: 'success',
      data: {
        data: {
          ...mockPickedStnResponse.data.data,
          status: { codeValue: 'Picked' },
          lines: [
            {
              ...mockPickedStnResponse.data.data.lines[0],
              pickedQty: 10,
              packedQty: 10
            },
            {
              ...mockPickedStnResponse.data.data.lines[1],
              pickedQty: 2,
              packedQty: 2
            }
          ]
        }
      }
    };
    mockStockService.detailStockTransfer.and.returnValue(of(allLinesPackedResponse));
    const infoSpy = spyOn((component as any).utilityService, 'showInfo');

    component.packStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    expect(component.stnDetails?.statusCode).toBe('Packed');
    expect(component.isStnPacked).toBeTrue();
    expect(component.isPackConfirmed).toBeTrue();
    expect(component.pendingLines.length).toBe(0);
    expect(component.stagedPackLines.length).toBe(2);
    expect(component.canDispatch).toBeTrue();
    expect(infoSpy).toHaveBeenCalledWith('All line items for this STN are already packed.');
  });

  it('should display serial numbers from ISTN-PICK instead of ISTN-SUBMIT or internalStockSerial', () => {
    const responseWithSubmitAndPick = {
      status: 'success',
      data: {
        data: {
          ...mockPickedStnResponse.data.data,
          internalStockSerial: [
            { serialNo: '16', itemId: 'item-2', internalStockLineId: 'line-2' },
            { serialNo: '17', itemId: 'item-2', internalStockLineId: 'line-2' },
            { serialNo: '18', itemId: 'item-2', internalStockLineId: 'line-2' },
            { serialNo: '19', itemId: 'item-2', internalStockLineId: 'line-2' },
            { serialNo: '20', itemId: 'item-2', internalStockLineId: 'line-2' }
          ],
          InventoryTransaction: [
            {
              docType: 'ISTN-SUBMIT',
              inventoryTransactionSerial: [
                { serialNo: '16' },
                { serialNo: '17' },
                { serialNo: '18' },
                { serialNo: '19' },
                { serialNo: '20' }
              ]
            },
            {
              docType: 'ISTN-PICK',
              inventoryTransactionSerial: [
                { serialNo: '16' },
                { serialNo: '17' },
                { serialNo: '18' },
                { serialNo: '19' }
              ]
            }
          ],
          lines: [
            mockPickedStnResponse.data.data.lines[0],
            {
              ...mockPickedStnResponse.data.data.lines[1],
              requestedQty: 5,
              pickedQty: 4
            }
          ]
        }
      }
    };
    mockStockService.detailStockTransfer.and.returnValue(of(responseWithSubmitAndPick));

    component.packStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    const nonSerializedLine = component.allLines.find(l => l.id === '43d0be3e-f2b3-4f96-baa5-f406f33b02fa');
    const serializedLine = component.allLines.find(l => l.id === 'line-2');
    expect(nonSerializedLine?.pickedSerials).toEqual([]);
    expect(serializedLine?.pickedSerials).toEqual(['16', '17', '18', '19']);
  });
});
