import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AccountService } from '../account.service';
import { VendorComponent } from './vendor.component';

describe('VendorComponent', () => {
  let component: VendorComponent;
  let fixture: ComponentFixture<VendorComponent>;
  let accountService: jasmine.SpyObj<AccountService>;

  beforeEach(async () => {
    const accountServiceSpy = jasmine.createSpyObj('AccountService', ['getVendor', 'activeInactiveVendor']);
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
});
