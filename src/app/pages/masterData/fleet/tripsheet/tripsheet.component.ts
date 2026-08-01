import { TranslationService } from '@/core/i18n/translation.service';
import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { Subject, takeUntil } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { FleetService } from '../fleet.service';

@Component({
  selector: 'app-tripsheet',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './tripsheet.component.html',
  styleUrl: './tripsheet.component.scss'
})
export class TripsheetComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private fleetService = inject(FleetService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);
  private translationService = inject(TranslationService);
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
    const finalPayload = this.buildPayload(payload);
    return this.fleetService.getTripsheet(finalPayload);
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
    this.showDelete = permissions.includes('delete');
  }

  getData(payload: any) {
    this.fleetService.getTripsheet(this.buildPayload()).subscribe(response => {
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
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),      ...extra,
      include: {
        vehicle: { select: { vehicleNumber: true } },
        driver: { select: { nameCode: true } },
        status: { select: { codeValue: true } },
        branch: { select: { nameCode: true } }
      }
    };
  }


  async addData() {
    this.router.navigate(['/masterData/fleet/tripsheet/tripsheet-form'], {
      // info: {
      //   master: 'tripsheet',
      //   initialValue: {},
      //   returnUrl: this.router.url
      // }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.fleetService.getTripsheet(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/masterData/fleet/tripsheet/tripsheet-form'], {
      state: {
        row: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectRowToEdit', 'Please select a row to edit.')
      );
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn(
        this.t('errorMessages.notAllowedToEdit', 'You are not allowed to edit this record.')
      );
      return;
    }
    this.router.navigate(['/masterData/fleet/tripsheet/tripsheet-form'], {
      state: {
        row: selected,
        returnUrl: this.router.url
      }
    });
  }

  tripsheetSettlement(row?: any) {
    if (!row) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectTripsheetForSettlement', 'Please select a tripsheet for settlement.')
      );
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    const tripsheetId = selected?.id || selected?.tripsheetId || selected?.tripsheetNo;
    if (!tripsheetId) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectTripsheetForSettlement', 'Please select a tripsheet for settlement.')
      );
      return;
    }
    this.router.navigate(['/masterData/fleet/tripsheet', tripsheetId], {
      state: {
        row: selected,
        returnUrl: this.router.url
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
      this.utilityService.showWarn(
        this.t('errorMessages.selectRowToDelete', 'Please select at least one tripsheet to delete.')
      );
      return;
    }

    const messageText = this.t(
      'dialogs.deleteConfirmationMessage',
      `Are you sure you want to delete ${idArray.length} tripsheet(s)?`
    );
    const headerText = this.t('dialogs.deleteConfirmation', 'Delete Confirmation');

    this.confirmationService.confirm({
      message: messageText,
      header: headerText,
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.fleetService?.deleteTripsheet(idArray)?.subscribe({
          next: (res: any) => {
            this.utilityService?.showError(res?.message);
            this.getData(this.lastPayload);
          },
          error: (err) => {
            this.utilityService.showError(err?.message);
          },
        });
      },
    });
  }

  operationalClose(row?: any) {
    if (!row) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectTripsheetForOperationalClose', 'Please select a tripsheet to operationally close.')
      );
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    const tripsheetId = selected?.id;
    if (!tripsheetId) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectTripsheetForOperationalClose', 'Please select a tripsheet to operationally close.')
      );
      return;
    }

    this.fleetService.operationalClose(tripsheetId).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || this.t('info.operationalCloseSuccess', 'Tripsheet operationally closed successfully.'));
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || err?.message || this.t('errorMessages.operationalCloseFailed', 'Failed to operationally close tripsheet.'));
      }
    });
  }

  financialClose(row?: any) {
    if (!row) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectTripsheetForFinancialClose', 'Please select a tripsheet to financially close.')
      );
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    const tripsheetId = selected?.id;
    if (!tripsheetId) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectTripsheetForFinancialClose', 'Please select a tripsheet to financially close.')
      );
      return;
    }

    this.fleetService.financialClose(tripsheetId).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || this.t('info.financialCloseSuccess', 'Tripsheet financially closed successfully.'));
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || err?.message || this.t('errorMessages.financialCloseFailed', 'Failed to financially close tripsheet.'));
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}



