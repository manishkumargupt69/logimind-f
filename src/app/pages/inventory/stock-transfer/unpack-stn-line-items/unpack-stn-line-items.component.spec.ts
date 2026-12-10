import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { UnpackStnLineItemsComponent } from './unpack-stn-line-items.component';
import { StockTransferService } from '../stock-transfer.service';

describe('UnpackStnLineItemsComponent', () => {
  let component: UnpackStnLineItemsComponent;
  let fixture: ComponentFixture<UnpackStnLineItemsComponent>;
  let mockStockService: jasmine.SpyObj<StockTransferService>;

  const mockPackedStnResponse = {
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
        ghuId: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db',
        ghuSerialNo: '102',
        ghu: {
          id: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db',
          nameCode: 'Serialized Box',
          ghuCode: { itemName: 'Box', serialNumber: true }
        },
        fromLocation: { id: 'loc-1', branchName: 'Gurgaon', nameCode: 'Gurgaon (GGN)' },
        toLocation: { id: 'loc-2', branchName: 'Navi Mumbai', nameCode: 'Navi Mumbai (3002)' },
        fromStore: { id: 'store-1', storeName: 'Dispatch Store' },
        toStore: { id: 'store-2', storeName: 'Navi Mumbai Warehouse' },
        itemGroup: { id: 'ig-1', nameCode: 'Fleet Maintenance (IG013)' },
        status: { codeValue: 'Dispatched' },
        InventoryTransaction: [
          {
            docType: 'ISTN-PACK',
            inventoryTransactionSerial: [
              { serialNo: 'SN001', itemId: 'item-2', internalStockLineId: 'line-2' },
              { serialNo: 'SN002', itemId: 'item-2', internalStockLineId: 'line-2' }
            ]
          }
        ],
        lines: [
          {
            id: '43d0be3e-f2b3-4f96-baa5-f406f33b02fa',
            istnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7',
            itemId: 'item-1',
            requestedQty: 10,
            pickedQty: 10,
            packedQty: 10,
            dispatchedQty: 10,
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
            packedQty: 2,
            dispatchedQty: 2,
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
      ['detailStockTransfer', 'unpackStockTransfer'],
      {
        stnSearchEndpoint: 'internalStockTransfer/search-internalStockTransfer',
        ghuSearchEndpoint: 'GHU/search-GHU'
      }
    );
    mockStockService.detailStockTransfer.and.returnValue(of(mockPackedStnResponse));
    mockStockService.unpackStockTransfer.and.returnValue(of({ status: 'success', message: 'Unpacked' }));

    await TestBed.configureTestingModule({
      imports: [UnpackStnLineItemsComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        MessageService,
        { provide: StockTransferService, useValue: mockStockService }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UnpackStnLineItemsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create with hidden dependent fields and open STN dropdown payload without status filter', () => {
    expect(component).toBeTruthy();
    expect(component.showStnDetailsFields).toBeFalse();
    expect(component.stnDropdownPayload).toEqual({
      sortOrder: 'desc',
      sortBy: 'createdAt',
      select: { id: true, stnNo: true }
    });
  });

  it('should load packed GHU items, stage partial/full unpack, and submit unpack payload', () => {
    component.unpackStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    expect(component.hasSearched).toBeTrue();
    expect(component.packedLines.length).toBe(2);
    expect(component.totalRemainingQty).toBe(12);
    expect(component.hasPrefilledGhu).toBeTrue();
    expect(component.isSelectedGhuSerialized).toBeTrue();

    const serializedRow = component.allLines.find(l => l.id === 'line-2');
    expect(serializedRow?.packedSerials).toEqual(['SN001', 'SN002']);

    component.onUnpackSingleRow(component.packedLines[0]);
    expect(component.stagedUnpackLines.length).toBe(1);
    expect(component.stagedUnpackLines[0].unpackedQty).toBe(10);

    component.ghuForm.patchValue({ remarks: 'Unpacked at hub' });
    expect(component.canConfirmUnpack).toBeTrue();

    (component as any).submitUnpackToApi();
    expect(mockStockService.unpackStockTransfer).toHaveBeenCalledWith(
      '52dcb6c6-6da7-47e9-be8b-835526e848c7',
      {
        ghuId: '2fa474c7-3e10-41d7-a03e-b9bf1fb0f9db',
        ghuSerialNo: '102',
        remarks: 'Unpacked at hub',
        lines: [
          {
            id: '43d0be3e-f2b3-4f96-baa5-f406f33b02fa',
            unpackedQty: 10
          }
        ]
      }
    );
    expect(component.packedLines.length).toBe(1);
    expect(component.isUnpackConfirmed).toBeFalse();
  });

  it('should unpack all items and allow navigating to Receive STN form', () => {
    const router = TestBed.inject(Router);
    const navSpy = spyOn(router, 'navigate').and.callThrough();

    component.unpackStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    component.onUnpackAllReady();
    expect(component.packedLines.length).toBe(0);
    expect(component.stagedUnpackLines.length).toBe(2);

    (component as any).submitUnpackToApi();
    expect(component.isUnpackConfirmed).toBeTrue();
    expect(component.canReceive).toBeTrue();

    component.onReceive();
    expect(navSpy).toHaveBeenCalledWith(
      ['/inventory/stock-transfer/receive-stn/form'],
      jasmine.objectContaining({
        state: jasmine.objectContaining({
          info: jasmine.objectContaining({ mode: 'receive' })
        })
      })
    );
  });

  it('should revert staged row back to packed items list', () => {
    component.unpackStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    const firstRow = component.packedLines[0];
    component.onUnpackSingleRow(firstRow);
    expect(component.stagedUnpackLines.length).toBe(1);
    expect(component.packedLines.length).toBe(1);

    component.onRevertUnpackRow(component.stagedUnpackLines[0]);
    expect(component.stagedUnpackLines.length).toBe(0);
    expect(component.packedLines.length).toBe(2);
  });

  it('should allow unpacking regardless of STN status without warning', () => {
    const pickedStatusResponse = {
      status: 'success',
      data: {
        data: {
          ...mockPackedStnResponse.data.data,
          status: { codeValue: 'Picked' }
        }
      }
    };
    mockStockService.detailStockTransfer.and.returnValue(of(pickedStatusResponse));
    const warnSpy = spyOn((component as any).utilityService, 'showWarn');

    component.unpackStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    expect(component.canEditUnpack).toBeTrue();
    expect(component.packedLines.length).toBe(2);
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
