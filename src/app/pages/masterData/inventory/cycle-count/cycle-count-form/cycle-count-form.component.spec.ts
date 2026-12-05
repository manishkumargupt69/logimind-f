import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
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
      ['getCycleCountDueItems', 'submitCycleCount', 'getCycleCountDetail'],
      {
        cycleCountDropdownEndpoints: {
          location: 'location/search-location',
          store: 'store/search-store',
          inventoryStatus: 'inventoryStatus/search-inventoryStatus',
          stockStatus: 'stockStatus/search-stockStatus'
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

  it('should fetch due items for selected location and populate count sheet rows', () => {
    component.onLocationSelect({ id: 'loc-1', nameCode: 'Gurgaon' });

    expect(inventoryServiceSpy.getCycleCountDueItems).toHaveBeenCalledWith({
      locationId: 'loc-1',
      blindCount: true,
      includeZeroStock: false
    });
    expect(component.tableRows().length).toBe(1);
    expect(component.tableRows()[0].get('itemCode')?.value).toBe('FORKLIFT');
  });

  it('should auto-select row and compute totalCountedQty when countedQty is entered', () => {
    component.onLocationSelect({ id: 'loc-1', nameCode: 'Gurgaon' });
    const row = component.tableRows()[0];

    row.get('countedQty')?.setValue(15);

    expect(row.get('selected')?.value).toBeTrue();
    expect(component.selectedCount()).toBe(1);
    expect(component.totalCountedQty()).toBe(15);
  });
});
