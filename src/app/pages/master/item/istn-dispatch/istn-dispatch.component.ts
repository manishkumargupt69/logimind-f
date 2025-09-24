import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { ItemService } from '../item.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-istn-dispatch',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './istn-dispatch.component.html',
  styleUrl: './istn-dispatch.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class IstnDispatchComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private itemService = inject(ItemService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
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

  exportFn = (payload: any) => this.itemService.getIStnDispatchList(payload);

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
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),


      "include": {
        "fromLocation": {
          "select": { "branchName": true }
        },
        "toLocation": {
          "select": { "branchName": true }
        },
        "transferStatus": {
          "select": { "codeValue": true }
        },
        "ISTNDispatchDetail": {
          "include": {
            "itemGroup": { "select": { "itemGroupName": true } },
            "itemSubGroup": { "select": { "itemSubGroupName": true } },
            "stockStatus": { "select": { "codeValue": true } },
            "uom": { "select": { "codeValue": true } }

          }
        }
      }
    };

    this.itemService.getIStnDispatchList(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/item/istn-dispatch/istn-dispatch-form'], {
      info: {
        master: 'istnDispatch',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/item/istn-dispatch/istn-dispatch-form'], {
      info: {
        master: 'istnDispatch',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one row to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} dispatch record(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.itemService.deleteIStnDispatch(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Dispatch record(s) deleted successfully.');
          },
          error: (err) => {
            this.utilityService.openSnackBar(err.error.message);
          }
        });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
