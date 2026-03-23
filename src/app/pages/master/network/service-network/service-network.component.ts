import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { ConfirmationService } from 'primeng/api';
import { NetworkService } from '../network.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject, takeUntil } from 'rxjs';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
  selector: 'app-service-network',
  standalone: true,
  providers: [ConfirmationService, UiLabelPipe],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './service-network.component.html',
  styleUrl: './service-network.component.scss',
  encapsulation: ViewEncapsulation.None,
})
export class ServiceNetworkComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private networkService = inject(NetworkService);
  private formEvents = inject(MasterFormEventsService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);
  private uiLabelPipe = inject(UiLabelPipe);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  columnDefs = [];
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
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

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.networkService.getServiceNetwork(finalPayload);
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

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      ...(this.lastPayload.sortBy ? { sortBy: this.lastPayload.sortBy } : {}),
      ...(this.lastPayload.sortOrder ? { sortOrder: this.lastPayload.sortOrder } : {}),
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      include: {
        serviceType: { select: { nameCode: true } },
        subServiceType: { select: { name: true } },
        network: true
      },
      ...extra
    };
  }

  getData(payload: any) {
    this.networkService.getServiceNetwork(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData() {
    this.router.navigate(['master/network/service-network/service-network-form'], {
    });
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar(
        this.uiLabelPipe.transform('errorMessages.selectRowToEdit', 'Please select a row to edit.')
      );
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.openSnackBar(
        this.uiLabelPipe.transform('errorMessages.notAllowedToEdit', 'You are not allowed to edit this record.')
      );
      return;
    }
    this.router.navigate(['master/network/service-network/service-network-form'], {
      state: {
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }
  
  viewData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar(
        this.uiLabelPipe.transform('errorMessages.selectRowToView', 'Please select a row to view.')
      );
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['master/network/service-network/service-network-form'], {
      state: {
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
      this.utilityService.openSnackBar(
        this.uiLabelPipe.transform('errorMessages.selectRowToDelete', 'Please select at least one row to delete.')
      );
      return;
    }

    const messageText = this.uiLabelPipe.transform(
      'dialogs.deleteConfirmationMessage',
      `Are you sure you want to delete ${idArray.length} service network(s)?`
    );
    const headerText = this.uiLabelPipe.transform('dialogs.deleteConfirmation', 'Delete Confirmation');

    this.confirmationService.confirm({
      message: messageText,
      header: headerText,
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.networkService.deleteServiceNetwork(idArray).subscribe({
          next: (res: any) => {
            // ✅ API response as-is
            this.utilityService.openSnackBar(res?.data?.message || res?.message || 'Service network(s) deleted successfully');
            this.getData(this.lastPayload);
          },
          error: (err: any) => {
            // ✅ API error as-is
            this.utilityService.openSnackBar(err?.error?.message || err?.message || 'Error deleting service network(s).');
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