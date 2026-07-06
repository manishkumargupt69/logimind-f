import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { SkeletonModule } from 'primeng/skeleton';
import { ButtonModule } from 'primeng/button';
import { CommonModule, DatePipe } from '@angular/common';
import { ConfirmationService } from 'primeng/api';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject, takeUntil } from 'rxjs';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { FleetService } from '../fleet.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { TmsDatePipe } from '@/shared/pipe/tms-date.pipe';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

@Component({
  selector: 'app-vehicle',
  standalone: true,
  providers: [ConfirmationService, DatePipe],
  imports: [MasterListComponent, ConfirmDialogModule, DialogModule, SkeletonModule, ButtonModule, CommonModule, SortableFilterTableComponent],
  templateUrl: './vehicle.component.html',
  styleUrl: './vehicle.component.scss',
  encapsulation: ViewEncapsulation.None
})

export class VehicleComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private fleetService = inject(FleetService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService)
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  columnDefs = [];
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150
  };
  ShowVehicleStatus = false;

  private readonly tmsDatePipe = inject(TmsDatePipe);

  // Vehicle Status Log dialog
  showStatusLogDialog = false;
  statusLogData: any[] = [];
  statusLogLoading = false;
  selectedVehicleNumber = '';
  selectedVehicleStatus = '';
  statusLogColumns: SortableFilterColumn[] = [];


  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };
  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.fleetService.getVehicle(finalPayload);
  };

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),      ...extra,
      include: {
        vehicleStatus: { select: { codeValue: true } },
        vehicleType: { select: { vehicleType: true } },
        segment: { select: { codeValue: true } },
        fleetTraffic: { select: { fleetTrafficName: true } },
        controllingLocation: { select: { nameCode: true } },
        vendor: { select: { id: true, nameCode: true } },
        company: { select: { id: true, nameCode: true } },
        make: { select: { nameCode: true } },
        model: { select: { modelName: true } },
        emissionStandard: { select: { codeValue: true } },
        documents: true,
        gpsDevices: {
          include: {
            vendor: { select: { nameCode: true } }
          }
        },
        insurances: {
          include: {
            insuranceVendor: { select: { nameCode: true } },
            claimStatus: { select: { codeValue: true } },
            insuranceType: { select: { codeValue: true } }
          }
        },
        ownershipHistories: true,
        preferredCustomers: {
          include: {
            customer: { select: { nameCode: true } }
          }
        }
      }
    };
  }
  constructor(private route: ActivatedRoute) { }

  ngOnInit(): void {
    // First try to get from query params
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        // Store in session storage for persistence
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        // If no query params, try to get from session storage
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });
    this.getData(this.lastPayload);
    this.setToolbarPermissions();
    this.statusLogColumns = [
      { key: 'oldStatus',      header: this.t('label.oldStatus', 'Old Status'),         sortable: true, filterable: true },
      { key: 'newStatus',      header: this.t('label.newStatus', 'New Status'),         sortable: true, filterable: true },
      { key: 'documentType',   header: this.t('label.documentType', 'Document Type'),  sortable: true, filterable: true },
      { key: 'documentNumber', header: this.t('label.documentNumber', 'Document No.'), sortable: true, filterable: true },
      { key: 'eventTime',      header: this.t('label.eventTime', 'Event Time'),        sortable: true, filterable: true,
        getValue: (row: any) => this.tmsDatePipe.transform(row.eventTime, 'datetime') },
      { key: 'remarks',        header: this.t('label.remarks', 'Remarks'),             sortable: true, filterable: true },
      { key: 'createdBy',      header: this.t('label.createdBy', 'Created By'),        sortable: true, filterable: true },
      { key: 'createdAt',      header: this.t('label.createdAt', 'Created At'),        sortable: true, filterable: true,
        getValue: (row: any) => this.tmsDatePipe.transform(row.createdAt, 'datetime') },
    ];
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  openVehicleStatus(event: any) {
    const row = Array.isArray(event) ? event[0] : event;
    if (!row?.id) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowForStatusLog', 'Please select a vehicle to view status log.'));
      return;
    }
    this.selectedVehicleNumber = row.vehicleNumber || '';
    this.selectedVehicleStatus = row.vehicleStatus?.codeValue || '';
    this.showStatusLogDialog = true;
    this.statusLogData = [];
    this.statusLogLoading = true;
    const payload = {
          select: {
             VehicleStatusLog:true
          }
    };
    this.fleetService.getVehicleStatusLogs(row.id, payload).subscribe({
      next: (response) => {
        this.statusLogData = response?.data?.data?.VehicleStatusLog || [];
        this.statusLogLoading = false;
      },
      error: () => {
        this.statusLogLoading = false;
        this.utilityService.showError(this.t('errorMessages.fetchStatusLogFailed', 'Failed to load vehicle status log.'));
      }
    });
  }

  getStatusSeverity(status: string | null): 'success' | 'info' | 'warn' | 'danger' | 'secondary' {
    if (!status) return 'secondary';
    const s = status.toLowerCase();
    if (s.includes('trip') || s.includes('active')) return 'success';
    if (s.includes('idle') || s.includes('available')) return 'info';
    if (s.includes('maintenance') || s.includes('service')) return 'warn';
    if (s.includes('breakdown') || s.includes('inactive')) return 'danger';
    return 'secondary';
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
    this.ShowVehicleStatus = permissions.includes('write');
  }

  getData(payload: any) {
    this.fleetService.getVehicle(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/masterData/fleet/vehicle/vehicle-form'], {
      info: {
        master: 'vehicle',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/masterData/fleet/vehicle/vehicle-form'], {
      info: {
        master: 'vehicle',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }
  viewData(row: any) {
    if (!row) {
      this.fleetService.getVehicle(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/masterData/fleet/vehicle/vehicle-form'], {
      info: {
        master: 'vehicle',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }
  confirmDelete(item: string | any | any[]) {
    const idArray = Array.isArray(item)
      ? item.map((row: any) => row.id || row).filter((id: any) => !!id)
      : typeof item === 'string'
        ? [item]
        : item && typeof item === 'object' && item.id
          ? [item.id]
          : [];

    if (idArray.length === 0) {
      this.utilityService.showWarn('Please select at least one vehicle to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} vehicle(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.fleetService.deleteVehicle(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
          }
        });
      },
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
