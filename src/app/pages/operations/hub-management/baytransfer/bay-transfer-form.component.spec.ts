import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { SESSION_KEYS, SessionContextService } from '@/core/session/session-context.service';
import { AdminService } from '@/pages/masterData/admin/admin.service';
import { HubManagementService } from '../hub.service';
import { BayTransferFormComponent } from './bay-transfer-form.component';

describe('BayTransferFormComponent', () => {
  let component: BayTransferFormComponent;
  let fixture: ComponentFixture<BayTransferFormComponent>;
  let sessionCtx: SessionContextService;
  let hubServiceSpy: jasmine.SpyObj<HubManagementService>;
  let adminServiceSpy: jasmine.SpyObj<AdminService>;

  beforeEach(async () => {
    localStorage.removeItem(SESSION_KEYS.BRANCH_ID);

    hubServiceSpy = jasmine.createSpyObj<HubManagementService>('HubManagementService', [
      'geteligibleCnList',
      'bayToBayTransfer',
      'getBaytransferDetail',
    ]);
    hubServiceSpy.geteligibleCnList.and.returnValue(of({ data: { data: [] } }));
    hubServiceSpy.bayToBayTransfer.and.returnValue(
      of({ status: 'success', data: {}, message: 'Transferred' } as any)
    );

    adminServiceSpy = jasmine.createSpyObj<AdminService>('AdminService', ['getLocation']);
    adminServiceSpy.getLocation.and.returnValue(of({ data: { data: [] } }));

    await TestBed.configureTestingModule({
      imports: [BayTransferFormComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations(),
        { provide: HubManagementService, useValue: hubServiceSpy },
        { provide: AdminService, useValue: adminServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParams: {} },
            queryParams: of({}),
          },
        },
      ],
    }).compileComponents();

    sessionCtx = TestBed.inject(SessionContextService);
    sessionCtx.branchId.set('');

    fixture = TestBed.createComponent(BayTransferFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem(SESSION_KEYS.BRANCH_ID);
  });

  it('should create with required branchId/toBayId and non-mandatory bayId', () => {
    expect(component).toBeTruthy();
    expect(component.bayTransferForm.get('branchId')?.hasError('required')).toBeTrue();
    expect(component.bayTransferForm.get('bayId')?.valid).toBeTrue();
    expect(component.bayTransferForm.get('toBayId')?.hasError('required')).toBeTrue();
  });

  it('should filter bay and destinationBay by SessionContextService branchId when present', () => {
    sessionCtx.branchId.set('branch-123');
    expect(component.bayPayload['filters']).toEqual({ branchId: 'branch-123' });
    expect(component.destinationBayPayload['filters']).toEqual({ branchId: 'branch-123' });
  });

  it('should fall back to localStorage selectBranchId when SessionContextService branchId is empty', () => {
    localStorage.setItem(SESSION_KEYS.BRANCH_ID, 'branch-storage-456');
    expect(component.destinationBayPayload['filters']).toEqual({ branchId: 'branch-storage-456' });
  });

  it('should omit filters when no current branchId is set', () => {
    expect(component.destinationBayPayload['filters']).toBeUndefined();
  });

  it('should update both bay payloads and reset selections when branchId changes', () => {
    component.bayTransferForm.patchValue({
      branchId: 'branch-1',
      bayId: 'bay-1',
      toBayId: 'bay-2',
    });
    expect(component.bayPayload['filters']).toEqual({ branchId: 'branch-1' });
    expect(component.destinationBayPayload['filters']).toEqual({ branchId: 'branch-1' });

    component.eligibleConsignments.set([{ id: 'cn-1', docNumber: 'CN-001' }]);
    component.selectedCnIds.set(new Set(['cn-1']));
    component.hasSearched.set(true);

    component.bayTransferForm.get('branchId')?.setValue('branch-2');

    expect(component.bayPayload['filters']).toEqual({ branchId: 'branch-2' });
    expect(component.destinationBayPayload['filters']).toEqual({ branchId: 'branch-2' });
    expect(component.bayTransferForm.get('bayId')?.value).toBe('');
    expect(component.bayTransferForm.get('toBayId')?.value).toBeNull();
    expect(component.eligibleConsignments()).toEqual([]);
    expect(component.selectedCnIds().size).toBe(0);
    expect(component.hasSearched()).toBeFalse();
  });

  it('should build hubCNInv search payload matching hub-loading with transactions some filter', () => {
    const withBay = component.buildCnSearchPayload('branch-1', 'bay-1');
    expect(withBay['filters']).toEqual({
      status: 'received',
      branchId: 'branch-1',
      bayId: 'bay-1',
      transactions: {
        some: {},
      },
    });
    expect((withBay['select'] as Record<string, unknown>)['transactions']).toEqual({
      select: {
        id: true,
        packageNumber: true,
        bayNumber: {
          select: {
            id: true,
            bayNumber: true,
            type: {
              select: {
                codeValue: true,
              },
            },
          },
        },
      },
    });

    const withoutBay = component.buildCnSearchPayload('branch-1', '');
    expect(withoutBay['filters']).toEqual({
      status: 'received',
      branchId: 'branch-1',
      transactions: {
        some: {},
      },
    });
  });

  it('should flatten transactions, sort by CN then GHU serial, display bayNumber, and send grouped minimal payload on save', () => {
    hubServiceSpy.geteligibleCnList.and.returnValue(
      of({
        status: 'success',
        data: {
          data: [
            {
              id: 'inv-2',
              gcId: 'gc-2',
              docNumber: 'CN58',
              totalPackages: 2,
              totalWeight: 2,
              totalVolume: 2662,
              weightUom: 'KG',
              transactions: [
                {
                  id: 'tx-1',
                  packageNumber: 'MY184',
                  bayNumber: {
                    id: 'bay-9',
                    bayNumber: 'BAY09DEC0001',
                    type: { codeValue: 'Staging' },
                  },
                  weightUom: 'KG',
                },
                {
                  id: 'tx-2',
                  packageNumber: 'GHU002',
                  bayNumber: null,
                  weightUom: 'KG',
                },
                {
                  id: 'tx-3',
                  packageNumber: 'MY183',
                  bayNumber: {
                    id: 'bay-3',
                    bayNumber: 'BAY03DEC0001',
                    type: { codeValue: 'Loading' },
                  },
                  weightUom: 'KG',
                },
              ],
            },
            {
              id: 'inv-1',
              gcId: 'gc-1',
              docNumber: 'CN53',
              totalPackages: 12,
              totalWeight: 0.144,
              totalVolume: 12,
              weightUom: 'KG',
              transactions: [
                {
                  id: 'tx-4',
                  packageNumber: 'MY162',
                  bayNumber: {
                    id: 'bay-2',
                    bayNumber: 'BAY02DEC0001',
                    type: { codeValue: 'Shortage' },
                  },
                  weightUom: 'KG',
                },
                {
                  id: 'tx-5',
                  packageNumber: 'GHU008',
                  bayNumber: null,
                  weightUom: 'KG',
                },
              ],
            },
          ],
        },
      })
    );

    component.bayTransferForm.patchValue({
      branchId: 'branch-1',
      bayId: '',
      toBayId: 'dest-bay-99',
      remarks: 'Assign to bay',
    });

    component.searchInventory();

    expect(hubServiceSpy.geteligibleCnList).toHaveBeenCalledWith(
      component.buildCnSearchPayload('branch-1', '')
    );
    expect(component.hasSearched()).toBeTrue();

    const rows = component.eligibleConsignments();
    expect(rows.length).toBe(5);
    expect(rows.map((r) => `${r.docNumber}:${r.packageNumber}:${r.bayNumber}:${r.bayType}`)).toEqual([
      'CN53:GHU008:-:-',
      'CN53:MY162:BAY02DEC0001:Shortage',
      'CN58:GHU002:-:-',
      'CN58:MY183:BAY03DEC0001:Loading',
      'CN58:MY184:BAY09DEC0001:Staging',
    ]);
    const bayNoIdx = component.eligibleColumns.findIndex((c) => c.key === 'bayNumber');
    const bayTypeIdx = component.eligibleColumns.findIndex((c) => c.key === 'bayType');
    expect(bayTypeIdx).toBe(bayNoIdx + 1);
    expect(component.eligibleColumns.map((c) => c.key)).toEqual([
      'select',
      'docNumber',
      'packageNumber',
      'bayNumber',
      'bayType',
      'customerName',
      'consignorName',
      'consigneeName',
    ]);

    // Select CN53 GHU008, CN58 GHU002 and CN58 MY183
    component.onRowSelect(true, rows[0]);
    component.onRowSelect(true, rows[2]);
    component.onRowSelect(true, rows[3]);
    component.onSaveDraft();

    expect(hubServiceSpy.bayToBayTransfer).toHaveBeenCalledWith({
      toBayId: 'dest-bay-99',
      ghuLabelSerial: ['GHU008', 'GHU002', 'MY183'],
      remarks: 'Assign to bay',
    });
  });

  it('should block save with error naming CNs missing GHU serials', () => {
    const utilitySpy = spyOn((component as any).utilityService, 'showError');
    component.eligibleConsignments.set([
      {
        id: 'tx-no-serial',
        hubCNInvId: 'inv-9',
        docNumber: 'CN99',
        packageNumber: '',
        bayNumber: '-',
      },
      {
        id: 'tx-with-serial',
        hubCNInvId: 'inv-10',
        docNumber: 'CN100',
        packageNumber: 'GHU100',
        bayNumber: 'BAY01',
      },
    ]);
    component.bayTransferForm.patchValue({
      branchId: 'branch-1',
      toBayId: 'dest-bay-99',
      remarks: 'Test',
    });

    component.onRowSelect(true, component.eligibleConsignments()[0]);
    component.onRowSelect(true, component.eligibleConsignments()[1]);

    component.onSaveDraft();
    expect(hubServiceSpy.bayToBayTransfer).not.toHaveBeenCalled();
    expect(utilitySpy).toHaveBeenCalledWith(jasmine.stringContaining('CN99'));
  });

  it('should support modal prefill mode and send ghuLabelSerial, remarks, and toBayId only', () => {
    component.isModal = true;
    component.prefillData = {
      items: [
        {
          id: 'tx-1',
          cnId: 'gc-1',
          gcNumber: 'CN31',
          ghuName: '6774432',
          quantity: 1,
          weight: 1,
          goodsValue: 0,
          selected: true,
        },
        {
          id: 'tx-2',
          cnId: 'gc-1',
          gcNumber: 'CN31',
          ghuName: '213331',
          quantity: 1,
          weight: 12,
          goodsValue: 0,
          selected: true,
        },
      ],
    };
    component.ngOnChanges({
      prefillData: {
        currentValue: component.prefillData,
        previousValue: null,
        firstChange: false,
        isFirstChange: () => false,
      },
    });

    component.bayTransferForm.patchValue({
      branchId: 'branch-1',
      toBayId: 'dest-bay-1',
      remarks: 'Excess transfer',
    });

    expect(component.isPrefillMode).toBeTrue();
    component.onSaveDraft();

    expect(hubServiceSpy.bayToBayTransfer).toHaveBeenCalledWith({
      toBayId: 'dest-bay-1',
      ghuLabelSerial: ['6774432', '213331'],
      remarks: 'Excess transfer',
    });
  });
});
