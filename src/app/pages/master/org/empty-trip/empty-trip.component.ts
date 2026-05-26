import { Component, ViewEncapsulation, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { Subject } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { DialogModule } from 'primeng/dialog';
import { CalendarModule } from 'primeng/calendar';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-empty-trip',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule, DialogModule, CalendarModule, InputTextModule, FormsModule, ButtonModule],
  templateUrl: './empty-trip.component.html',
  styleUrl: './empty-trip.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class EmptyTripComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private utilityService = inject(UtilityService);
  private orgService = inject(OrgService);
  private formEvents = inject(MasterFormEventsService);
  private fieldConfigService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  lastSelectedRows: any[] = [];
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  selectedRow: any = null;
  showCancelDialog = false;
  showEndDateDialog = false;
  cancelReason = '';
  selectedEndDate: Date | null = null;
  isProcessing = false;
  columnDefs = [];
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => {
    const selectedIds = this.lastSelectedRows.map((r: any) => r?.id).filter(Boolean);
    const extraFilters = selectedIds.length > 0
      ? { filters: { id: { in: selectedIds } } }
      : {};
    const finalPayload = this.buildPayload({ ...payload, ...extraFilters });
    return this.orgService.getEmptyTrip(finalPayload);
  };

  constructor(private route: ActivatedRoute) { }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });
    this.getData(this.lastPayload);
    this.setToolbarPermissions();
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = false;
  }

  getData(payload: any) {
    this.orgService.getEmptyTrip(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra,
      filters: { loadStatus: 'EMPTY' },
      include: {
        vehicle: { select: { vehicleNumber: true } },
        driver: { select: { nameCode: true } },
        status: { select: { codeValue: true } },
        route: { select: { name: true } }
      }
    };
  }

  addData() {
    this.router.navigate(['/master/org/empty-trip/empty-trip-form'], {
      state: { row: null }
    });
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/master/org/empty-trip/empty-trip-form'], {
      state: { row: selected }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.getData(this.lastPayload);
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/org/empty-trip/empty-trip-form'], {
      state: { row: selected, viewOnly: true }
    });
  }

  get isCancelEnabled(): boolean {
    return !!(this.selectedRow && this.selectedRow?.status?.codeValue !== 'Cancelled');
  }

  get isEndDateEnabled(): boolean {
    return !!this.selectedRow;
  }

  onSelectionChange(event: any) {
    this.lastSelectedRows = Array.isArray(event) ? event : [];
    this.selectedRow = Array.isArray(event) ? event[0] : event;
  }

  openCancelDialog(row: any): void {
    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected) {
      this.utilityService.showWarn('Please select a row first');
      return;
    }
    this.selectedRow = selected;
    this.cancelReason = '';
    this.showCancelDialog = true;
  }

  onCancelConfirm(): void {
    if (!this.cancelReason.trim()) {
      this.utilityService.showWarn('Please enter a reason');
      return;
    }
    this.isProcessing = true;
    this.orgService.cancelEmptyTrip(this.selectedRow.id, { reason: this.cancelReason }).subscribe({
      next: (res: any) => {
        this.isProcessing = false;
        this.showCancelDialog = false;
        this.cancelReason = '';
        this.utilityService.showSuccess(res?.message || 'Trip cancelled successfully');
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        this.isProcessing = false;
        this.utilityService.showError(err?.error?.message || 'Cancel failed');
      }
    });
  }

  openEndDateDialog(row: any): void {
    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected) {
      this.utilityService.showWarn('Please select a row first');
      return;
    }
    this.selectedRow = selected;
    this.selectedEndDate = null;
    this.showEndDateDialog = true;
  }

  onEndDateConfirm(): void {
    if (!this.selectedEndDate) {
      this.utilityService.showWarn('Please select an end date');
      return;
    }
    this.isProcessing = true;
    this.orgService.updateEmptyTrip(this.selectedRow.id, { endDate: this.selectedEndDate }).subscribe({
      next: (res: any) => {
        this.isProcessing = false;
        this.showEndDateDialog = false;
        this.selectedEndDate = null;
        this.utilityService.showSuccess(res?.message || 'End date updated successfully');
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        this.isProcessing = false;
        this.utilityService.showError(err?.error?.message || 'Update failed');
      }
    });
  }


  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}