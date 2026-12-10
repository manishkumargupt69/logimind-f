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
            itemId: 'e2e70a7f-8429-4b01-bb37-97eaca1daac6',
            requestedQty: 10,
            pickedQty: 10,
            uom: 'NOS',
            stockStatus: { id: 'ss-1', nameCode: 'Available (AVL)' },
            inventoryStatus: { id: 'is-1', nameCode: 'New (NEW)' },
            item: { id: 'e2e70a7f-8429-4b01-bb37-97eaca1daac6', itemName: 'Apms', serialNumber: false },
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

  it('should add GHU to right table, select it, pack non-serial items inside it, and submit pack payload', () => {
    component.packStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    // Packing before adding/selecting a GHU should warn and not pack
    const warnSpy = spyOn((component as any).utilityService, 'showWarn');
    const nonSerialRow = component.pendingLines[0];
    nonSerialRow.packQtyInput = 2;
    component.onPackSingleRow(nonSerialRow);
    expect(warnSpy).toHaveBeenCalled();
    expect(component.packedGhus.length).toBe(0);

    // Add GHU -> appears in right table, expanded & selected
    component.onGhuSelect({
      id: '64bf329e-6a56-444a-b08f-cfcb4bec4ad6',
      nameCode: 'Box 1',
      ghuCode: { itemName: 'Box', serialNumber: false }
    });
    component.ghuForm.patchValue({ ghuId: '64bf329e-6a56-444a-b08f-cfcb4bec4ad6', remarks: 'okk' });
    component.onAddGhu();

    expect(component.packedGhus.length).toBe(1);
    expect(component.packedGhus[0].expanded).toBeTrue();
    expect(component.activeGhuLocalId).toBe(component.packedGhus[0].localId);
    expect(component.canConfirmPack).toBeFalse(); // empty GHU cannot be confirmed yet

    // Pack 2 qty of Apms into selected GHU
    nonSerialRow.packQtyInput = 2;
    component.onPackSingleRow(nonSerialRow);

    expect(component.packedGhus[0].lines.length).toBe(1);
    expect(component.packedGhus[0].lines[0].packedQty).toBe(2);
    expect(component.pendingLines[0].remainingQty).toBe(8);
    expect(component.canConfirmPack).toBeTrue();

    (component as any).submitPackToApi();
    expect(mockStockService.packStockTransfer).toHaveBeenCalledWith(
      '52dcb6c6-6da7-47e9-be8b-835526e848c7',
      {
        pack: [
          {
            ghuId: '64bf329e-6a56-444a-b08f-cfcb4bec4ad6',
            remarks: 'okk',
            lines: [
              {
                itemId: 'e2e70a7f-8429-4b01-bb37-97eaca1daac6',
                packedQty: 2
              }
            ]
          }
        ]
      }
    );
    expect(component.pendingLines.length).toBe(1);
    expect(component.isPackConfirmed).toBeFalse();
  });

  it('should add multiple GHUs, switch selection, toggle collapse on GHU rows and panels, and pack serialized items', () => {
    component.packStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    // Add GHU 1 (non-serialized)
    component.onGhuSelect({
      id: 'ghu-1-id',
      nameCode: 'Standard Crate',
      ghuCode: { itemName: 'Crate', serialNumber: false }
    });
    component.ghuForm.patchValue({ ghuId: 'ghu-1-id', remarks: 'Crate 1' });
    component.onAddGhu();

    // Add GHU 2 (serialized)
    component.onGhuSelect({
      id: 'ghu-2-id',
      nameCode: 'Serialized Box',
      ghuCode: { itemName: 'Box', serialNumber: true }
    });
    component.ghuForm.patchValue({ ghuId: 'ghu-2-id', ghuSerialNo: 'GHU-102', remarks: 'Box 2' });
    component.onAddGhu();

    expect(component.packedGhus.length).toBe(2);
    expect(component.activeGhuLocalId).toBe(component.packedGhus[1].localId);

    // Select GHU 1 and pack 4 Apms + 1 Battery (SN001)
    component.onSelectGhuRow(component.packedGhus[0]);
    expect(component.activeGhuLocalId).toBe(component.packedGhus[0].localId);

    const apmsRow = component.pendingLines.find(l => l.itemId === 'e2e70a7f-8429-4b01-bb37-97eaca1daac6')!;
    apmsRow.packQtyInput = 4;
    component.onPackSingleRow(apmsRow);

    const batteryRow = component.pendingLines.find(l => l.itemId === 'item-2')!;
    batteryRow.packQtyInput = 1;
    component.onPackSingleRow(batteryRow);
    expect(component.serialDialogVisible).toBeTrue();
    component.toggleSerialSelection(component.availableSerialOptions[0]);
    component.confirmSelectedSerials();

    // Collapse GHU 1 row and test panel collapse toggles
    component.toggleGhuRowExpand(component.packedGhus[0]);
    expect(component.packedGhus[0].expanded).toBeFalse();
    component.toggleLeftPanel();
    expect(component.leftPanelCollapsed).toBeTrue();
    component.toggleRightPanel();
    expect(component.rightPanelCollapsed).toBeTrue();
    component.toggleLeftPanel();
    component.toggleRightPanel();

    // Select GHU 2 and pack remaining 6 Apms + 1 Battery (SN002)
    component.onSelectGhuRow(component.packedGhus[1]);
    component.onPackAllReady();
    expect(component.serialDialogVisible).toBeTrue();
    expect(component.availableSerialOptions.find(o => o.serialNo === 'SN001')?.usedInOtherGhu).toBeTrue();
    component.autoSelectSerials();
    expect(component.tempSelectedSerials).toEqual(['SN002']);
    component.confirmSelectedSerials();

    expect(component.canConfirmPack).toBeTrue();
    (component as any).submitPackToApi();
    expect(mockStockService.packStockTransfer).toHaveBeenCalledWith(
      '52dcb6c6-6da7-47e9-be8b-835526e848c7',
      {
        pack: [
          {
            ghuId: 'ghu-1-id',
            remarks: 'Crate 1',
            lines: [
              { itemId: 'e2e70a7f-8429-4b01-bb37-97eaca1daac6', packedQty: 4 },
              { itemId: 'item-2', packedQty: 1, serialNo: ['SN001'] }
            ]
          },
          {
            ghuId: 'ghu-2-id',
            ghuSerialNo: 'GHU-102',
            remarks: 'Box 2',
            lines: [
              { itemId: 'e2e70a7f-8429-4b01-bb37-97eaca1daac6', packedQty: 6 },
              { itemId: 'item-2', packedQty: 1, serialNo: ['SN002'] }
            ]
          }
        ]
      }
    );
    expect(component.isPackConfirmed).toBeTrue();
    expect(component.canDispatch).toBeTrue();
  });

  it('should restore items back to pending list when removing a line or GHU', () => {
    component.packStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    component.onGhuSelect({
      id: 'ghu-1-id',
      nameCode: 'Crate A',
      ghuCode: { itemName: 'Crate', serialNumber: false }
    });
    component.ghuForm.patchValue({ ghuId: 'ghu-1-id' });
    component.onAddGhu();

    const apmsRow = component.pendingLines[0];
    apmsRow.packQtyInput = 5;
    component.onPackSingleRow(apmsRow);
    expect(component.pendingLines.find(l => l.itemId === 'e2e70a7f-8429-4b01-bb37-97eaca1daac6')?.remainingQty).toBe(5);

    // Remove line from GHU -> restores 5
    component.onRemoveLineFromGhu(component.packedGhus[0], component.packedGhus[0].lines[0]);
    expect(component.packedGhus[0].lines.length).toBe(0);
    expect(component.pendingLines.find(l => l.itemId === 'e2e70a7f-8429-4b01-bb37-97eaca1daac6')?.remainingQty).toBe(10);

    // Pack again then remove entire GHU -> restores 10 and clears activeGhuLocalId
    apmsRow.packQtyInput = 6;
    component.onPackSingleRow(apmsRow);
    component.onRemovePackedGhu(component.packedGhus[0]);
    expect(component.packedGhus.length).toBe(0);
    expect(component.activeGhuLocalId).toBeNull();
    expect(component.pendingLines.find(l => l.itemId === 'e2e70a7f-8429-4b01-bb37-97eaca1daac6')?.remainingQty).toBe(10);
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
    expect(component.packedGhus.length).toBe(1);
    expect(component.packedGhus[0].readonly).toBeTrue();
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
    expect(component.packedGhus[0].lines.length).toBe(2);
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

  it('should default returnUrl to /inventory/stock-transfer/pack-stn and enforce viewOnly mode', () => {
    expect(component.returnUrl).toBe('/inventory/stock-transfer/pack-stn');

    const router = TestBed.inject(Router);
    const navByUrlSpy = spyOn(router, 'navigateByUrl').and.resolveTo(true);
    component.onBack();
    expect(navByUrlSpy).toHaveBeenCalledWith('/inventory/stock-transfer/pack-stn');

    component.isViewOnly = true;
    component.packStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    expect(component.canEditPack).toBeFalse();
    expect(component.canConfirmPack).toBeFalse();
    expect(component.canDispatch).toBeFalse();
  });

  it('should include packDetails in detail payload and group packDetails into GHU cards', () => {
    const responseWithPackDetails = {
      status: 'success',
      data: {
        data: {
          ...mockPickedStnResponse.data.data,
          status: { codeValue: 'Packed' },
          packDetails: [
            {
              id: 'pd-1',
              internalStockTransferId: '52dcb6c6-6da7-47e9-be8b-835526e848c7',
              internalStockLineId: '43d0be3e-f2b3-4f96-baa5-f406f33b02fa',
              itemId: 'e2e70a7f-8429-4b01-bb37-97eaca1daac6',
              ghuId: '64bf329e-6a56-444a-b08f-cfcb4bec4ad6',
              ghuCode: 'GHU002',
              ghuName: 'Cartoon Box (GHU002)',
              ghuSerialNo: null,
              packedQty: 10,
              serialNo: null,
              remarks: 'Box A'
            },
            {
              id: 'pd-2',
              internalStockTransferId: '52dcb6c6-6da7-47e9-be8b-835526e848c7',
              internalStockLineId: 'line-2',
              itemId: 'item-2',
              ghuId: '64bf329e-6a56-444a-b08f-cfcb4bec4ad6',
              ghuCode: 'GHU002',
              ghuName: 'Cartoon Box (GHU002)',
              ghuSerialNo: null,
              packedQty: 2,
              serialNo: ['SN001', 'SN002'],
              remarks: 'Box A'
            }
          ]
        }
      }
    };
    mockStockService.detailStockTransfer.and.returnValue(of(responseWithPackDetails));

    component.packStnForm.patchValue({ stnId: '52dcb6c6-6da7-47e9-be8b-835526e848c7' });
    component.searchStnDetails();

    expect(mockStockService.detailStockTransfer).toHaveBeenCalledWith(
      '52dcb6c6-6da7-47e9-be8b-835526e848c7',
      jasmine.objectContaining({
        include: jasmine.objectContaining({
          packDetails: true
        })
      })
    );
    expect(component.packedGhus.length).toBe(1);
    expect(component.packedGhus[0].ghuLabel).toBe('Cartoon Box (GHU002)');
    expect(component.packedGhus[0].remarks).toBe('Box A');
    expect(component.packedGhus[0].readonly).toBeTrue();
    expect(component.packedGhus[0].lines.length).toBe(2);
    expect(component.packedGhus[0].lines[1].serialNo).toEqual(['SN001', 'SN002']);
  });
});
