import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router, provideRouter } from '@angular/router';
import { MessageService } from 'primeng/api';
import { of } from 'rxjs';

import { CycleCountComponent } from './cycle-count.component';
import { InventoryService } from '../inventory.service';

describe('CycleCountComponent', () => {
  let component: CycleCountComponent;
  let fixture: ComponentFixture<CycleCountComponent>;
  let router: Router;
  let inventoryServiceSpy: jasmine.SpyObj<InventoryService>;

  beforeEach(async () => {
    inventoryServiceSpy = jasmine.createSpyObj<InventoryService>('InventoryService', [
      'getCycleCountList',
      'getCycleCountDetail',
      'unwrapCycleCountDetail'
    ]);

    inventoryServiceSpy.getCycleCountList.and.returnValue(
      of({
        status: 'success',
        data: {
          value: [
            {
              id: 'cc-1',
              countNumber: 'CC002',
              locationId: 'loc-1',
              locationName: 'Gurgaon',
              storeId: 'store-1',
              storeName: 'Dispatch Store',
              countType: 'FSN_ABC',
              status: 'Submitted',
              totalItems: 1,
              matchedItems: 0,
              discrepantItems: 1,
              totalVarianceQty: -140,
              remarks: null
            }
          ],
          totalRecords: 1
        }
      })
    );

    const mockDetail = {
      id: 'cc-1',
      locationId: 'loc-1',
      storeId: 'store-1',
      remarks: 'Scheduled cycle count',
      items: []
    };

    inventoryServiceSpy.getCycleCountDetail.and.returnValue(
      of({
        status: 'success',
        data: mockDetail
      })
    );

    inventoryServiceSpy.unwrapCycleCountDetail.and.returnValue(mockDetail);

    await TestBed.configureTestingModule({
      imports: [CycleCountComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        provideRouter([]),
        MessageService,
        { provide: InventoryService, useValue: inventoryServiceSpy }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(CycleCountComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load cycle count list', () => {
    expect(component).toBeTruthy();
    expect(inventoryServiceSpy.getCycleCountList).toHaveBeenCalled();
    expect(component.rowData.length).toBe(1);
    expect(component.totalItems).toBe(1);
  });

  it('should navigate to cycle-count-form on addData()', () => {
    const navSpy = spyOn(router, 'navigate');
    component.addData();

    expect(navSpy).toHaveBeenCalledWith(
      ['/masterData/inventory/cycle-count/cycle-count-form'],
      jasmine.objectContaining({
        info: jasmine.objectContaining({
          master: 'cycle-count',
          viewOnly: false
        })
      })
    );
  });

  it('should enable showEdit based on permissions', () => {
    expect(component.showEdit).toBeTrue();
  });

  it('should navigate with viewOnly: false on editData() for draft/saved row', () => {
    const navSpy = spyOn(router, 'navigate');
    component.editData({ id: 'cc-1', status: 'Draft' });

    expect(inventoryServiceSpy.getCycleCountDetail).not.toHaveBeenCalled();
    expect(navSpy).toHaveBeenCalledWith(
      ['/masterData/inventory/cycle-count/cycle-count-form'],
      jasmine.objectContaining({
        info: jasmine.objectContaining({
          master: 'cycle-count',
          initialValue: { id: 'cc-1', status: 'Draft' },
          viewOnly: false
        })
      })
    );
  });

  it('should prevent editing when record is already submitted', () => {
    const navSpy = spyOn(router, 'navigate');
    component.editData({ id: 'cc-1', status: 'Submitted' });

    expect(inventoryServiceSpy.getCycleCountDetail).not.toHaveBeenCalled();
    expect(navSpy).not.toHaveBeenCalled();
  });

  it('should navigate in viewOnly mode on viewData()', () => {
    const navSpy = spyOn(router, 'navigate');
    component.viewData({ id: 'cc-1' });

    expect(inventoryServiceSpy.getCycleCountDetail).not.toHaveBeenCalled();
    expect(navSpy).toHaveBeenCalledWith(
      ['/masterData/inventory/cycle-count/cycle-count-form'],
      jasmine.objectContaining({
        info: jasmine.objectContaining({
          master: 'cycle-count',
          initialValue: { id: 'cc-1' },
          viewOnly: true
        })
      })
    );
  });
});
