import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AccountService } from '../account.service';
import { VendorComponent } from './vendor.component';

describe('VendorComponent', () => {
  let component: VendorComponent;
  let fixture: ComponentFixture<VendorComponent>;
  let accountService: jasmine.SpyObj<AccountService>;

  beforeEach(async () => {
    const accountServiceSpy = jasmine.createSpyObj('AccountService', [
      'getVendor',
      'activeInactiveVendor',
      'getVendorActiveInactiveHistory'
    ]);
    accountServiceSpy.getVendor.and.returnValue(of({ data: { data: [], totalRecords: 0 } }));

    await TestBed.configureTestingModule({
      imports: [VendorComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AccountService, useValue: accountServiceSpy }
      ]
    })
    .compileComponents();

    accountService = TestBed.inject(AccountService) as jasmine.SpyObj<AccountService>;
    fixture = TestBed.createComponent(VendorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have isDeletedFilterActive false initially and not send deleted in filters', () => {
    expect(component.isDeletedFilterActive).toBeFalse();
    expect(component.deletedFilterButtonLabel).toBe('Blocked Vendors');
    expect(component.deletedFilterButtonIcon).toBe('pi pi-ban');

    const payload = component.buildPayload();
    expect(payload.filters?.deleted).toBeUndefined();
    expect(payload.include?.approvals).toEqual({
      select: {
        approvedBy: true,
        approvedAt: true
      }
    });
  });

  it('should toggle isDeletedFilterActive to true, reset page to 1, and send deleted:true in filters object', () => {
    component.lastPayload.page = 3;
    component.toggleDeletedFilter();

    expect(component.isDeletedFilterActive).toBeTrue();
    expect(component.lastPayload.page).toBe(1);
    expect(component.deletedFilterButtonLabel).toBe('Active Vendors');
    expect(component.deletedFilterButtonIcon).toBe('pi pi-users');

    const payload = component.buildPayload();
    expect(payload.filters).toBeDefined();
    expect(payload.filters.deleted).toBeTrue();
    expect(accountService.getVendor).toHaveBeenCalled();
  });

  it('should toggle back to false and remove deleted from filters', () => {
    component.isDeletedFilterActive = true;
    component.toggleDeletedFilter();

    expect(component.isDeletedFilterActive).toBeFalse();
    const payload = component.buildPayload();
    expect(payload.filters?.deleted).toBeUndefined();
    expect(payload.include?.approvals).toEqual({
      select: {
        approvedBy: true,
        approvedAt: true
      }
    });
  });

  it('should show Block when active vendor is selected and send isActive:false on submit', () => {
    const activeVendor = { id: 'v1', name: 'Vendor 1', status: { codeValue: 'Approved' }, isActive: true };
    component.onSelectionChange(activeVendor);

    expect(component.toggleButtonLabel).toBe('Block');
    expect(component.toggleButtonIcon).toBe('pi pi-ban');

    component.toggleVendorStatus();
    expect(component.showVendorStatusDialog).toBeTrue();
    expect(component.pendingIsActive).toBeFalse();
    expect(component.dialogTitle).toBe('Block Vendor');

    accountService.activeInactiveVendor.and.returnValue(of({ message: 'Success' }));
    component.statusForm.controls.reason.setValue('Test Reason');
    component.submitVendorStatus();

    expect(accountService.activeInactiveVendor).toHaveBeenCalledWith('v1', {
      isActive: false,
      reason: 'Test Reason'
    });
  });

  it('should show Unblock when deleted/inactive vendor is selected and send isActive:true on submit', () => {
    const deletedVendor = { id: 'v2', name: 'Vendor 2', status: { codeValue: 'Approved' }, isActive: false, deleted: true };
    component.onSelectionChange(deletedVendor);

    expect(component.toggleButtonLabel).toBe('Unblock');
    expect(component.toggleButtonIcon).toBe('pi pi-check-circle');

    component.toggleVendorStatus();
    expect(component.showVendorStatusDialog).toBeTrue();
    expect(component.pendingIsActive).toBeTrue();
    expect(component.dialogTitle).toBe('Unblock Vendor');

    accountService.activeInactiveVendor.and.returnValue(of({ message: 'Success' }));
    component.statusForm.controls.remark.setValue('Unblocking vendor');
    component.submitVendorStatus();

    expect(accountService.activeInactiveVendor).toHaveBeenCalledWith('v2', {
      isActive: true,
      remark: 'Unblocking vendor'
    });
  });

  it('should enable unblock button when blocked vendor row is selected even if not approved', () => {
    const blockedVendorNotApproved = { id: 'v3', name: 'Vendor 3', status: { codeValue: 'Blocked' }, deleted: true };
    component.onSelectionChange(blockedVendorNotApproved);

    expect(component.canToggleActiveStatus).toBeTrue();
    expect(component.canEditVendor).toBeFalse();
  });

  it('should enable edit button for active vendor but disable for blocked vendor', () => {
    const activeVendor = { id: 'v1', name: 'Vendor 1', status: { codeValue: 'Approved' }, isActive: true };
    component.onSelectionChange(activeVendor);
    expect(component.canEditVendor).toBeTrue();

    const blockedVendor = { id: 'v2', name: 'Vendor 2', status: { codeValue: 'Blocked' }, isActive: false };
    component.onSelectionChange(blockedVendor);
    expect(component.canEditVendor).toBeFalse();
  });

  it('should enable blocked history button whenever a vendor is selected regardless of blocked filter', () => {
    expect(component.canViewBlockedHistory).toBeFalse();

    const activeVendor = { id: 'v1', name: 'Vendor 1', isActive: true };
    component.onSelectionChange(activeVendor);
    expect(component.canViewBlockedHistory).toBeTrue();

    component.toggleDeletedFilter();
    expect(component.isDeletedFilterActive).toBeTrue();
    expect(component.canViewBlockedHistory).toBeFalse();

    const blockedVendor = { id: 'v2', name: 'Vendor 2', isActive: false, deleted: true };
    component.onSelectionChange(blockedVendor);
    expect(component.canViewBlockedHistory).toBeTrue();
  });

  it('should not open blocked history modal when no vendor is selected', () => {
    component.openBlockedHistory();

    expect(component.showBlockedHistoryDialog).toBeFalse();
    expect(accountService.getVendorActiveInactiveHistory).not.toHaveBeenCalled();
  });

  it('should load blocked history and open modal when vendor is selected', () => {
    const blockedVendor = { id: '3af91592-71f8-4941-a767-e2c80c45d059', nameCode: 'Test Vendor' };
    const mockHistory = [
      {
        id: 'h1',
        vendorId: blockedVendor.id,
        oldIsActive: false,
        newIsActive: true,
        action: 'ACTIVATE',
        reason: null,
        remark: null,
        changedById: 'u1',
        changedBy: 'Admin',
        changedByRole: 'Client Admin',
        clientId: 1024,
        companyId: 'c1',
        createdAt: '2026-12-01 11:37:39'
      }
    ];
    accountService.getVendorActiveInactiveHistory.and.returnValue(
      of({
        status: 'success',
        message: 'Loaded',
        data: { data: mockHistory, totalRecords: 1, totalPages: 1, currentPage: 1 }
      })
    );

    component.onSelectionChange(blockedVendor);
    component.openBlockedHistory();

    expect(component.showBlockedHistoryDialog).toBeTrue();
    expect(component.isLoadingBlockedHistory).toBeFalse();
    expect(accountService.getVendorActiveInactiveHistory).toHaveBeenCalledWith(blockedVendor.id, {
      page: 1,
      limit: 50,
      include: {}
    });
    expect(component.blockedHistoryList).toEqual(mockHistory);
    expect(component.blockedHistoryTotalRecords).toBe(1);
    expect(component.blockedHistoryError).toBeNull();
    expect(component.getHistoryActionLabel('DEACTIVATE')).toBe('Blocked');
    expect(component.getHistoryActionLabel('ACTIVATE')).toBe('Unblocked');
    expect(component.blockedHistoryColumns.map(col => col.key)).toEqual([
      'changedBy',
      'reason',
      'remark',
      'createdAt',
      'action'
    ]);
    expect(component.blockedHistoryColumns.find(col => col.key === 'changedBy')?.header).toBe('Blocked By | Unblocked By');
    expect(component.blockedHistoryColumns.find(col => col.key === 'remark')?.header).toBe('Remarks');
    expect(component.blockedHistoryColumns.find(col => col.key === 'createdAt')?.header).toBe('Blocked At | Unblocked At');
  });

  it('should handle error when loading blocked history fails and reset on close', () => {
    const blockedVendor = { id: 'v4', name: 'Vendor 4' };
    accountService.getVendorActiveInactiveHistory.and.returnValue(
      throwError(() => ({ error: { message: 'History API failed' } }))
    );

    component.openBlockedHistory(blockedVendor);

    expect(component.showBlockedHistoryDialog).toBeTrue();
    expect(component.isLoadingBlockedHistory).toBeFalse();
    expect(component.blockedHistoryList).toEqual([]);
    expect(component.blockedHistoryError).toBe('History API failed');

    component.closeBlockedHistoryDialog();
    expect(component.showBlockedHistoryDialog).toBeFalse();
    expect(component.blockedHistoryVendor).toBeNull();
    expect(component.blockedHistoryError).toBeNull();
  });
});
