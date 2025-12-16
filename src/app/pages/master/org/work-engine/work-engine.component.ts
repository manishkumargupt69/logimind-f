import {
  Component,
  ViewEncapsulation,
  inject,
  OnDestroy,
  OnInit
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { CommonModule } from '@angular/common';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { FormsModule } from '@angular/forms';
import { OrgService } from '../org.service'; // Ensure this includes workEngine methods

@Component({
  selector: 'app-work-engine',
  standalone: true,
  providers: [ConfirmationService],
  imports: [CommonModule, MasterListComponent, ConfirmDialogModule, FormsModule],
  templateUrl: './work-engine.component.html',
  styleUrls: ['./work-engine.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class WorkEngineComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private orgService = inject(OrgService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 15, search: '', sortBy: '', sortOrder: '' };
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
  showWorkEngineForm = false;
  selectedRow: any = null;
  formMode: 'add' | 'edit' = 'add';

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => this.orgService.getWorkEngine(payload);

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
      ...(payload.sortBy ? { sortBy: payload.sortBy } : { sortBy: 'createdAt' }),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : { sortOrder: 'desc' }),
      ...(payload.filters ? { filters: payload.filters } : {}),
      "include": {
        "WorkEngineLevel": {
          "include": {
            "workEngine": true,
            "level": true,
            "department": true,
            "role": {
              include: {
                role: {select: {nameCode: true}}
              }
            }
          }
        },
        // "level": true,
        "documentType": true,
        // "WorkEngineHistory": true,



      }
    };
    this.orgService.getWorkEngine(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  async addData() {
    this.router.navigate(['/master/org/work-engine/work-engine-form']);
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    let details = Array.isArray(selected.details) ? selected.details : [];
    if (!details.length && Array.isArray(selected.WorkEngineLevel)) {
      details = selected.WorkEngineLevel.map((lvl: any) => ({
        departmentId: lvl.departmentId || lvl.department?.id || null,
        levelId: lvl.levelId || lvl.level?.id || null,
        from: lvl.fromValue ?? lvl.from ?? null,
        to: lvl.toValue ?? lvl.to ?? null,
        roleIds: Array.isArray(lvl.role) ? lvl.role.map((r: any) => r.roleId) : []
      }));
    }
    const initialValue = { ...selected, details };
    this.router.navigate(['/master/org/work-engine/work-engine-form'], {
      state: {
        initialValue,
        returnUrl: this.router.url
      }
    });
  }
  viewData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to view.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    let details = Array.isArray(selected.details) ? selected.details : [];
    if (!details.length && Array.isArray(selected.WorkEngineLevel)) {
      details = selected.WorkEngineLevel.map((lvl: any) => ({
        departmentId: lvl.departmentId || lvl.department?.id || null,
        levelId: lvl.levelId || lvl.level?.id || null,
        from: lvl.fromValue ?? lvl.from ?? null,
        to: lvl.toValue ?? lvl.to ?? null,
        roleIds: Array.isArray(lvl.role) ? lvl.role.map((r: any) => r.roleId) : []
      }));
    }
    const initialValue = { ...selected, details };
    this.router.navigate(['/master/org/work-engine/work-engine-form'], {
      state: {
        initialValue,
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
      this.utilityService.openSnackBar('Please select at least one work engine to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} work engine(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.orgService?.deleteWorkEngine(idArray)?.subscribe({
          next: () => {
            this.utilityService?.openSnackBar('Work engine(s) deleted successfully.');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            this.utilityService.openSnackBar(err?.error?.message || 'Error deleting work engine(s).');
          },
        });
      },
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
