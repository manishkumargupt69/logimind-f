import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ConfirmationService, MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { CycleCountFormComponent } from './cycle-count-form.component';
import { InventoryService } from '../../inventory.service';

describe('CycleCountFormComponent', () => {
  let component: CycleCountFormComponent;
  let fixture: ComponentFixture<CycleCountFormComponent>;
  let inventoryServiceSpy: jasmine.SpyObj<InventoryService>;

  beforeEach(async () => {
    inventoryServiceSpy = jasmine.createSpyObj<InventoryService>(
      'InventoryService',
      ['getCycleCountDueItems', 'submitCycleCount', 'getCycleCountDetail', 'unwrapCycleCountDetail'],
      {
        cycleCountDropdownEndpoints: {
          location: 'location/search-location',
          store: 'store/search-store'
        }
      }
    );

    inventoryServiceSpy.getCycleCountDueItems.and.returnValue(
      of({
        status: 'success',
        message: 'Due cycle count items fetched successfully.',
        data: {
          locationId: 'loc-1',
          locationName: 'Gurgaon',
          storeId: null,
          storeName: null,
          countType: 'FSN_ABC',
          blindCount: true,
          totalDueItems: 1,
          items: [
            {
              itemId: 'item-1',
              nameCode: 'Fork Lift (FORKLIFT)',
              itemCode: 'FORKLIFT',
              itemName: 'Fork Lift',
              uom: 'UNIT',
              itemGroupName: 'Material Handling Equipment',
              itemSubGroupName: 'Forklifts',
              countType: 'FSN_ABC',
              abcCategory: 'C',
              fsnCategory: 'Slow-moving',
              fsn_abc: 'S_C',
              intervalDays: 60,
              lastCountDate: null,
              nextDueDate: '2026-12-05 12:45:28',
              overdueDays: null,
              neverCounted: true
            }
          ]
        }
      })
    );

    inventoryServiceSpy.submitCycleCount.and.returnValue(
      of({
        status: 'success',
        message: 'Cycle count submitted successfully.'
      })
    );

    await TestBed.configureTestingModule({
      imports: [CycleCountFormComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        MessageService,
        { provide: InventoryService, useValue: inventoryServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CycleCountFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should fetch due items only on Search click and allow moving items between tables', () => {
    inventoryServiceSpy.getCycleCountDueItems.calls.reset();
    component.cycleCountForm.patchValue({ date: new Date(2026, 11, 9) }, { emitEvent: false });
    component.onLocationSelect({ id: 'loc-1', nameCode: 'Gurgaon' });
    component.onStoreSelect({ id: 'store-1', storeName: 'Main Store' });
    expect(inventoryServiceSpy.getCycleCountDueItems).not.toHaveBeenCalled();

    component.fetchDueItems();

    expect(inventoryServiceSpy.getCycleCountDueItems).toHaveBeenCalledTimes(1);
    expect(inventoryServiceSpy.getCycleCountDueItems).toHaveBeenCalledWith({
      locationId: 'loc-1',
      storeId: 'store-1',
      date: '2026-12-09'
    });
    const nameCodeCol = component.dueTableColumns().find((c) => c.key === 'nameCode');
    expect(nameCodeCol).toBeDefined();
    expect(nameCodeCol?.frozen).toBe('left');
    expect(component.dueTableColumns().some((c) => c.key === 'itemCode' || c.key === 'itemName')).toBeFalse();
    expect(component.dueRows().length).toBe(1);
    expect(component.getDueItemNameCode(component.dueRows()[0])).toBe('Fork Lift (FORKLIFT)');
    expect(component.tableRows().length).toBe(0);

    // No selection -> addDueItemsAction acts as Add All
    component.addDueItemsAction();
    expect(component.dueRows().length).toBe(0);
    expect(component.tableRows().length).toBe(1);
    expect(component.tableRows()[0].get('itemCode')?.value).toBe('FORKLIFT');

    component.removeCountItem(component.tableRows()[0]);
    expect(component.tableRows().length).toBe(0);
    expect(component.dueRows().length).toBe(1);

    // With selection -> addDueItemsAction acts as Add Selected
    component.onDueRowCheckboxChange(component.dueRows()[0], true);
    expect(component.dueSelectedCount()).toBe(1);
    component.addDueItemsAction();
    expect(component.dueRows().length).toBe(0);
    expect(component.tableRows().length).toBe(1);
  });

  it('should not fetch due items when store or date is missing', () => {
    inventoryServiceSpy.getCycleCountDueItems.calls.reset();
    component.cycleCountForm.patchValue({ locationId: 'loc-1', storeId: null }, { emitEvent: false });
    component.fetchDueItems();
    expect(inventoryServiceSpy.getCycleCountDueItems).not.toHaveBeenCalled();
    expect(component.cycleCountForm.get('storeId')?.touched).toBeTrue();

    component.cycleCountForm.patchValue({ locationId: 'loc-1', storeId: 'store-1', date: null }, { emitEvent: false });
    component.fetchDueItems();
    expect(inventoryServiceSpy.getCycleCountDueItems).not.toHaveBeenCalled();
    expect(component.cycleCountForm.get('date')?.touched).toBeTrue();
  });

  it('should compute totalCountedQty when countedQty is entered on added item', () => {
    component.onLocationSelect({ id: 'loc-1', nameCode: 'Gurgaon' });
    component.onStoreSelect({ id: 'store-1', storeName: 'Main Store' });
    component.fetchDueItems();
    component.addDueItemsAction();
    const row = component.tableRows()[0];

    row.get('countedQty')?.setValue(15);

    expect(component.selectedCount()).toBe(1);
    expect(component.totalCountedQty()).toBe(15);
  });

  it('should save added rows with submit: false on Save and submit: true on Submit', () => {
    component.cycleCountForm.patchValue({ date: new Date(2026, 11, 9) });
    component.onLocationSelect({ id: 'loc-1', nameCode: 'Gurgaon' });
    component.onStoreSelect({ id: 'store-1', storeName: 'Main Store' });
    component.fetchDueItems();
    component.addDueItemsAction();

    const row = component.tableRows()[0];
    row.get('countedQty')?.setValue(12);
    row.get('remarks')?.setValue('Verified count');

    component.confirmSubmit(false);

    expect(inventoryServiceSpy.submitCycleCount).toHaveBeenCalledWith({
      locationId: 'loc-1',
      storeId: 'store-1',
      submit: false,
      items: [
        {
          itemId: 'item-1',
          countedQty: 12,
          remarks: 'Verified count'
        }
      ]
    });

    inventoryServiceSpy.submitCycleCount.calls.reset();
    (component as unknown as { executeSubmit: (rows: unknown[], isSubmit?: boolean) => void }).executeSubmit(
      [row],
      true
    );

    expect(inventoryServiceSpy.submitCycleCount).toHaveBeenCalledWith({
      locationId: 'loc-1',
      storeId: 'store-1',
      submit: true,
      items: [
        {
          itemId: 'item-1',
          countedQty: 12,
          remarks: 'Verified count'
        }
      ]
    });
  });

  it('should fetch details via GET_DETAILS in edit mode, disable add-only mode, and save with id', () => {
    const detailRecord = {
      id: 'cc-edit-1',
      locationId: 'loc-1',
      locationName: 'Gurgaon',
      storeId: 'store-1',
      storeName: 'Main Store',
      countDate: '2026-12-09',
      status: 'Draft',
      items: [
        {
          itemId: 'item-1',
          itemCode: 'FORKLIFT',
          itemName: 'Fork Lift',
          uom: 'UNIT',
          countedQty: 7,
          remarks: 'Draft count'
        }
      ]
    };

    inventoryServiceSpy.getCycleCountDetail.and.returnValue(
      of({ status: 'success', data: detailRecord })
    );
    inventoryServiceSpy.unwrapCycleCountDetail.and.returnValue(detailRecord);

    const originalState = window.history.state;
    window.history.replaceState(
      { info: { master: 'cycle-count', initialValue: { id: 'cc-edit-1', status: 'Draft' }, viewOnly: false } },
      ''
    );

    const editFixture = TestBed.createComponent(CycleCountFormComponent);
    const editComponent = editFixture.componentInstance;
    editFixture.detectChanges();

    expect(inventoryServiceSpy.getCycleCountDetail).toHaveBeenCalledWith('cc-edit-1');
    expect(editComponent.isAddMode()).toBeFalse();
    expect(editComponent.isEditMode()).toBeTrue();
    expect(editComponent.viewOnly()).toBeFalse();
    expect(editComponent.cycleCountForm.get('locationId')?.disabled).toBeTrue();
    expect(editComponent.cycleCountForm.get('storeId')?.disabled).toBeTrue();
    expect(editComponent.cycleCountForm.get('date')?.disabled).toBeTrue();
    expect(editComponent.itemsFormArray.enabled).toBeTrue();
    expect(editComponent.tableRows().length).toBe(1);
    expect(editComponent.totalCountedQty()).toBe(7);

    editComponent.tableRows()[0].get('countedQty')?.setValue(9);
    inventoryServiceSpy.submitCycleCount.calls.reset();
    editComponent.confirmSubmit(false);

    expect(inventoryServiceSpy.submitCycleCount).toHaveBeenCalledWith({
      id: 'cc-edit-1',
      locationId: 'loc-1',
      storeId: 'store-1',
      submit: false,
      items: [
        {
          itemId: 'item-1',
          countedQty: 9,
          remarks: 'Draft count'
        }
      ]
    });

    window.history.replaceState(originalState, '');
  });

  it('should warn before changing store when Items to Count is non-empty and clear on accept', () => {
    const confirmationService = fixture.debugElement.injector.get(ConfirmationService);
    const confirmSpy = spyOn(confirmationService, 'confirm');

    component.onLocationSelect({ id: 'loc-1', nameCode: 'Gurgaon' });
    component.onStoreSelect({ id: 'store-1', storeName: 'Store 1' });
    component.fetchDueItems();
    component.addDueItemsAction();
    expect(component.tableRows().length).toBe(1);

    component.onStoreSelect({ id: 'store-2', storeName: 'Store 2' });
    expect(confirmSpy).toHaveBeenCalled();

    const confirmCall = confirmSpy.calls.mostRecent().args[0];
    confirmCall.reject?.();
    expect(component.cycleCountForm.get('storeId')?.value).toBe('store-1');
    expect(component.tableRows().length).toBe(1);

    confirmCall.accept?.();
    expect(component.cycleCountForm.get('storeId')?.value).toBe('store-2');
    expect(component.tableRows().length).toBe(0);
  });

  it('should toggle left and right panels horizontally', () => {
    expect(component.leftPanelCollapsed()).toBeFalse();
    expect(component.rightPanelCollapsed()).toBeFalse();

    component.toggleLeftPanel();
    expect(component.leftPanelCollapsed()).toBeTrue();

    component.toggleRightPanel();
    expect(component.rightPanelCollapsed()).toBeTrue();
  });

  it('should load cycle count details in viewOnly modal mode using @Input editId', () => {
    const detailRecord = {
      id: 'cc-modal-1',
      locationId: 'loc-1',
      locationName: 'Gurgaon',
      storeId: 'store-1',
      storeName: 'Main Store',
      countDate: '2026-12-09',
      status: 'Submitted',
      items: [
        {
          itemId: 'item-1',
          itemCode: 'FORKLIFT',
          itemName: 'Fork Lift',
          uom: 'UNIT',
          countedQty: 10,
          remarks: 'Modal view'
        }
      ]
    };

    inventoryServiceSpy.getCycleCountDetail.and.returnValue(of({ status: 'success', data: detailRecord }));
    inventoryServiceSpy.unwrapCycleCountDetail.and.returnValue(detailRecord);
    inventoryServiceSpy.getCycleCountDetail.calls.reset();

    const modalFixture = TestBed.createComponent(CycleCountFormComponent);
    const modalComponent = modalFixture.componentInstance;
    modalComponent.editId = 'cc-modal-1';
    modalComponent.viewOnlyInput = true;
    modalComponent.isModal = true;
    modalComponent.showActions = false;
    modalFixture.detectChanges();

    expect(inventoryServiceSpy.getCycleCountDetail).toHaveBeenCalledWith('cc-modal-1');
    expect(modalComponent.viewOnly()).toBeTrue();
    expect(modalComponent.cycleCountForm.disabled).toBeTrue();
    expect(modalComponent.tableRows().length).toBe(1);
    expect(modalFixture.nativeElement.querySelector('.dynamic-form-sticky-actions')).toBeNull();
  });
});
