import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { Subject, takeUntil } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { ProcessService } from '../process.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import * as XLSX from 'xlsx';
import { environment } from 'src/environment/environment';

@Component({
  selector: 'app-bulk-upload',
  standalone: true,
  providers: [ConfirmationService, UiLabelPipe],
  imports: [MasterListComponent, ConfirmDialogModule, UiLabelPipe],
  templateUrl: './bulk-upload.component.html',
  styleUrl: './bulk-upload.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class BulkUploadComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private processService = inject(ProcessService);
  private formEvents = inject(MasterFormEventsService);
  private fieldConfigService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);
  private uiLabelPipe = inject(UiLabelPipe);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  show1Button = false;
  moduleName = '';
  componentName = '';
  selectedRow: any = null;
  columnDefs = []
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

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      ...(this.lastPayload.sortBy ? { sortBy: this.lastPayload.sortBy } : { sortBy: 'createdAt' }),
      ...(this.lastPayload.sortOrder ? { sortOrder: this.lastPayload.sortOrder } : { sortOrder: 'desc' }),
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra,
      include: {
        module: { select: { componentName: true } },
        subModule: { select: { componentName: true } },
        component: { select: { componentName: true } },
        subComponent: { select: { componentName: true } },
        status: { select: { codeValue: true } },
        tempRow: { select: { id: true } }
      }
    };
  }

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.processService.getBulkUpload(finalPayload);
  };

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
    this.show1Button = permissions.includes('write');
  }

  getData(payload: any) {
    this.processService.getBulkUpload(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData() {
    this.router.navigate(['/master/process/bulk-upload/bulkupload-form'], {
      queryParams: {
        mode: 'add',
        returnUrl: this.router.url
      }
    });
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.selectRowToEdit', 'Please select a row to edit.')
      );
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.notAllowedToEdit', 'You are not allowed to edit this record.')
      );
      return;
    }
    this.router.navigate(['/master/process/bulk-upload/bulkupload-form'], {
      state: { row: selected }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.processService.getBulkUpload(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    // const selected = Array.isArray(row) ? row[0] : row;
    // this.router.navigate(['/master/process/bulk-upload/bulkupload-form'], {
    //   state: {
    //     ...selected,
    //     viewOnly: true,
    //     returnUrl: this.router.url
    //   }
    // });
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.selectRowToDelete', 'Please select at least one row to delete.')
      );
      return;
    }

    const messageText = this.uiLabelPipe.transform(
      'dialogs.deleteConfirmationMessage',
      `Are you sure you want to delete ${idArray.length} support ticket(s)?`
    );
    const headerText = this.uiLabelPipe.transform('dialogs.deleteConfirmation', 'Delete Confirmation');

    this.confirmationService.confirm({
      message: messageText,
      header: headerText,
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.processService.deleteSupportTicket(idArray).subscribe({
          next: (res: any) => {
            this.getData(this.lastPayload);
            this.utilityService.showSuccess(res?.data?.message || res?.message);
          },
          error: (err: any) => {
            this.utilityService.showError(err?.error?.message || err?.message);
          }
        });
      },
    });
  }

  onSelectionChange(row: any) {
    this.selectedRow = Array.isArray(row) ? row[0] : row;
  }

  get isButton1Enabled(): boolean {
    return !!(this.selectedRow && this.selectedRow?.status?.codeValue === 'Error');
  }

  openValidRecordForm(row: any) {
    const selected = Array.isArray(row) ? row[0] : row;
    const tempId = selected?.tempRow?.id || selected?.id;

    this.processService.downloadTempFile(tempId).subscribe({
      next: (response: any) => {
        const downloadUrl = response?.data?.downloadUrl;
        const baseUrl = environment.baseUrls.api.replace(/\/$/, '');
        const fileUrl = baseUrl + (downloadUrl.startsWith('/') ? downloadUrl : '/' + downloadUrl);

        fetch(fileUrl)
          .then(res => res.arrayBuffer())
          .then(buffer => {
            const workbook = XLSX.read(buffer, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData: any[] = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

            const rawData = jsonData.map((row: any, index: number) => {
              const { Error, ...rest } = row;
              return {
                data: rest,
                errorMessage: Error || null,
                rowIndex: index + 2
              };
            });

    this.router.navigate(['/master/process/bulk-file-upload/excel-data'], {
              state: { rawData, tempId }
            });
          });
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || 'Failed');
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
