import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { Subject } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { HubManagementService } from '../hub.service';

@Component({
  selector: 'app-bay-transfer-list',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './baytransfer.component.html',
  styleUrl: './baytransfer.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class BayTransferListComponent implements OnDestroy {

  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private hubService = inject(HubManagementService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = {
    page: 1,
    limit: 50,
    search: '',
    sortBy: 'eventDate',
    sortOrder: 'desc',
    filters: {
      movementType: 'BAY_TRANSFER'
    }
  };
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
    const exportPayload = {
      ...payload,
      sortBy: payload?.sortBy || 'eventDate',
      sortOrder: payload?.sortOrder || 'desc',
      filters: {
        ...(payload?.filters || {}),
        movementType: 'BAY_TRANSFER'
      }
    };
    return this.hubService.getBaytransfer(exportPayload);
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
    this.lastPayload = {
      ...this.lastPayload,
      ...payload,
      filters: {
        ...(this.lastPayload.filters || {}),
        ...(payload?.filters || {}),
        movementType: 'BAY_TRANSFER'
      }
    };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = false;
    this.showAdd = permissions.includes('write');
    this.showEdit = false;
    this.showDelete = false;
  }

  getData(payload: any) {
    const apiPayload = {
      page: payload?.page || 1,
      limit: payload?.limit || 50,
      sortBy: payload?.sortBy || 'eventDate',
      sortOrder: payload?.sortOrder || 'desc',
      filters: {
        ...(payload?.filters || {}),
        movementType: 'BAY_TRANSFER'
      },
      ...(payload?.search
        ? (typeof payload.search === 'object' ? { search: payload.search } : { search: { name: payload.search } })
        : {})
    };
    this.hubService.getBaytransfer(apiPayload).subscribe((response: any) => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || response?.data?.totalCount || 0;
    });
  }

  async addData() {
    this.router.navigate(['/operations/hub-management/bay-transfer/bay-transfer-form'], {
      info: {
        master: 'baytransfer',
        initialValue: {},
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
      this.utilityService.showWarn(this.t('errorMessages.selectAtLeastOneRecordToDelete', 'Please select at least one record to delete.'));
      return;
    }

    this.confirmationService.confirm({
      message: this.t('dialogs.confirmDeleteRecords', 'Are you sure you want to delete {count} record(s)?', { count: idArray.length }),
      header: this.t('dialogs.deleteConfirmation', 'Delete Confirmation'),
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.hubService?.deleteBaytransfer(idArray)?.subscribe({
          next: () => {
            this.getData(this.lastPayload);
          },
        });
      },
    });
  }
  async editData(row: any) {
    if (!row) {
      this.utilityService.showWarn(this.t('errorMessages.selectRowToEdit', 'Please select a row to edit.'));
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/operations/hub-management/bay-transfer/bay-transfer-form'], {
      info: {
        master: 'baytransfer',
        initialValue: selected,
        returnUrl: this.router.url
      },
      queryParams: {
        mode: 'edit',
        id: selected.id
      }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.getData(this.lastPayload);
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/operations/hub-management/bay-transfer/bay-transfer-form'], {
      info: {
        master: 'baytransfer',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      },
      queryParams: {
        mode: 'view',
        id: selected.id
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
