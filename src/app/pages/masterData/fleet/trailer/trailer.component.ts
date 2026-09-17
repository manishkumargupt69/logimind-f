import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputTextModule } from 'primeng/inputtext';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { ConfirmationService } from 'primeng/api';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { Subject, takeUntil } from 'rxjs';
import { FleetService } from '../fleet.service';

@Component({
  selector: 'app-trailer',
  standalone: true,
  providers: [ConfirmationService],
  imports: [
    CommonModule,
    FormsModule,
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    ButtonModule,
    DatePickerModule,
    InputTextModule,
    LazyDropdownComponent
  ],
  templateUrl: './trailer.component.html',
  styleUrl: './trailer.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class TrailerComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private fleetService = inject(FleetService);
  readonly translationService = inject(TranslationService);
  private destroy$ = new Subject<void>();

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

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  // Attach / Detach dialog state
  showAttachDetachDialog = false;
  isSubmittingAttachDetach = false;
  selectedTrailerId: string | null = null;
  selectedVehicleId: string | null = null;
  selectedVehicleNumber: string = '';
  selectedVehicleData: any = null;
  attachDetachDate: Date | null = new Date();
  remarks: string = '';
  isVehicleAttached = false;
  attachDetachButtonLabel = 'Attach / Detach Vehicle';
  attachDetachDialogHeader = 'Attach / Detach Vehicle';
  vehicleEndpoint = 'vehicle/search-vehicle';

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.fleetService.getTrailer(finalPayload);
  };

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra,
      include: {
        trailerStatus: { select: { codeValue: true } },
        controllingLocation: { select: { nameCode: true } },
        segment: { select: { codeValue: true } },
        accountLedger: { select: { accountLedgerName: true } },
        attachedVehicle: { select: { id: true, vehicleNumber: true } },
        horseHistory: { select: { vehicle: { select: { vehicleNumber: true, id: true } }, fromDate: true, toDate: true, remarks: true } }
      }
    };
  }

  constructor(private route: ActivatedRoute) { }

  t(key: string, fallback: string): string {
    return this.translationService.translate(key, fallback);
  }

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
    this.attachDetachButtonLabel = this.t('buttons.attachDetachVehicle', 'Attach / Detach Vehicle');
    this.attachDetachDialogHeader = this.t('dialogs.attachDetachVehicle', 'Attach / Detach Vehicle');
    this.getData(this.lastPayload);
    this.setToolbarPermissions();
  }

  onRowSelectionChange(selected: any): void {
    const row = Array.isArray(selected) ? selected[0] : selected;
    if (row) {
      const isAttached = !!(row.attachedVehicleId || row.attached);
      this.isVehicleAttached = isAttached;
      this.attachDetachButtonLabel = isAttached
        ? this.t('buttons.detachVehicle', 'Detach Vehicle')
        : this.t('buttons.attachVehicle', 'Attach Vehicle');
    } else {
      this.isVehicleAttached = false;
      this.attachDetachButtonLabel = this.t('buttons.attachDetachVehicle', 'Attach / Detach Vehicle');
    }
  }

  onVehicleSelect(event: any): void {
    if (event) {
      this.selectedVehicleNumber = event.vehicleNumber || event.label || '';
    } else {
      this.selectedVehicleNumber = '';
    }
  }

  openAttachDetachDialog(row: any): void {
    if (!row) {
      this.utilityService.showWarn(this.t('info.selectRow', 'Please select a row.'));
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!selected) {
      this.utilityService.showWarn(this.t('info.selectRow', 'Please select a row.'));
      return;
    }

    this.selectedTrailerId = selected.id || null;
    this.attachDetachDate = new Date();
    this.remarks = '';

    const attachedVehId = selected.attachedVehicleId || selected.attachedVehicle?.id;
    const attachedVehNumber = selected.attachedVehicle?.vehicleNumber;

    const isAttached = !!(attachedVehId || selected.attachedVehicle || selected.attached);
    this.isVehicleAttached = isAttached;

    this.attachDetachDialogHeader = isAttached
      ? this.t('dialogs.detachVehicle', 'Detach Vehicle')
      : this.t('dialogs.attachVehicle', 'Attach Vehicle');

    if (attachedVehId) {
      this.selectedVehicleId = attachedVehId;
      this.selectedVehicleNumber = attachedVehNumber || '';
      this.selectedVehicleData = {
        id: attachedVehId,
        vehicleNumber: attachedVehNumber || attachedVehId
      };
    } else {
      this.selectedVehicleId = null;
      this.selectedVehicleNumber = '';
      this.selectedVehicleData = null;
    }

    this.showAttachDetachDialog = true;
  }

  submitAttachDetach(): void {
    if (!this.selectedTrailerId) {
      this.utilityService.showWarn(this.t('info.selectTrailer', 'Trailer is required.'));
      return;
    }

    if (!this.attachDetachDate) {
      this.utilityService.showWarn(this.t('info.selectDate', 'Date is required.'));
      return;
    }

    const dateIso = this.attachDetachDate instanceof Date
      ? this.attachDetachDate.toISOString()
      : new Date(this.attachDetachDate).toISOString();

    this.isSubmittingAttachDetach = true;

    if (this.isVehicleAttached) {
      // POST /trailer/detach-vehicle { trailerId, toDate, remarks }
      const payload = {
        trailerId: this.selectedTrailerId,
        toDate: dateIso,
        remarks: this.remarks || ''
      };

      this.fleetService.detachTrailerVehicle(payload).pipe(
        takeUntil(this.destroy$)
      ).subscribe({
        next: (res: any) => {
          this.isSubmittingAttachDetach = false;
          this.utilityService.showSuccess(res?.message || this.t('info.detachSuccess', 'Vehicle detached successfully.'));
          this.showAttachDetachDialog = false;
          this.getData(this.lastPayload);
        },
        error: () => {
          this.isSubmittingAttachDetach = false;
        }
      });
    } else {
      // POST /trailer/attach-vehicle { trailerId, vehicleId, vehicleNumber, fromDate, remarks }
      if (!this.selectedVehicleId) {
        this.utilityService.showWarn(this.t('info.selectVehicle', 'Vehicle is required.'));
        this.isSubmittingAttachDetach = false;
        return;
      }

      const payload = {
        trailerId: this.selectedTrailerId,
        vehicleId: this.selectedVehicleId,
        vehicleNumber: this.selectedVehicleNumber || '',
        fromDate: dateIso,
        remarks: this.remarks || ''
      };

      this.fleetService.attachTrailerVehicle(payload).pipe(
        takeUntil(this.destroy$)
      ).subscribe({
        next: (res: any) => {
          this.isSubmittingAttachDetach = false;
          this.utilityService.showSuccess(res?.message || this.t('info.attachSuccess', 'Vehicle attached successfully.'));
          this.showAttachDetachDialog = false;
          this.getData(this.lastPayload);
        },
        error: () => {
          this.isSubmittingAttachDetach = false;
        }
      });
    }
  }

  resetAttachDetachForm(): void {
    this.selectedTrailerId = null;
    this.selectedVehicleId = null;
    this.selectedVehicleNumber = '';
    this.selectedVehicleData = null;
    this.attachDetachDate = new Date();
    this.remarks = '';
    this.isSubmittingAttachDetach = false;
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
    this.showDelete = permissions.includes('delete');
  }

  getData(payload: any) {
    this.fleetService.getTrailer(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/masterData/fleet/trailer/trailer-form'], {
      info: {
        master: 'trailer',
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
    this.router.navigate(['/masterData/fleet/trailer/trailer-form'], {
      info: {
        master: 'trailer',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.fleetService.getTrailer(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/masterData/fleet/trailer/trailer-form'], {
      info: {
        master: 'trailer',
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
      this.utilityService.showWarn('Please select at least one trailer to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} trailer(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.fleetService.deleteTrailer(idArray).subscribe({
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
