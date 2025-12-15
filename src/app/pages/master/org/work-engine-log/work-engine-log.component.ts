import { Component, ViewEncapsulation, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '@/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { Subject } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { ProcurementService } from '@/pages/procurement/procurement.service';
@Component({
  selector: 'app-work-engine-log',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './work-engine-log.component.html',
  styleUrl: './work-engine-log.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class WorkEngineLogComponent implements OnInit, OnDestroy {
  selectedRow: any = null;

  get enableApproval() {
    const selected = this.selectedRow;
    if (Array.isArray(selected)) {
      return selected.length === 1 && selected[0]?.status?.toUpperCase() !== 'REJECTED' && selected[0]?.status?.toUpperCase() !== 'APPROVED';
    } else if (selected) {
      return selected.status?.toUpperCase() !== 'APPROVED' && selected.status?.toUpperCase() !== 'REJECTED';
    }
    return false;
  }
  // Called when row selection changes in master-list
  onSelectionChange(selected: any) {
    this.selectedRow = selected;
  }

  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private process_Service = inject(ProcurementService);

  private formEvents = inject(MasterFormEventsService);
  private roleManagementService = inject(RoleManagementService);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();

  // Table & Data Properties
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 15, search: '', sortBy: '', sortOrder: '' };

  // Permission & UI Controls
  showView = false;
  showAdd = false;
  showEdit = false;
  showDelete = false;

  moduleName = '';
  componentName = '';
  columnDefs: any[] = [];

  defaultColDef = {
    resizable: true,
    editable: false,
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

  exportFn = (payload: any) => this.process_Service.getApprovalList(payload);

  ngOnInit(): void {
    // Get module/component context (for role-based permissions)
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
    const permissions = this.roleManagementService.getPermissionsForComponent(
      this.moduleName,
      this.componentName
    );
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
  }

  getData(payload: any) {
    payload.filters = payload.filters || {};
    payload.filters.status = 'APPROVED';
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        department: true,
        documentType: true,
        role: {
          include: {
            role: { select: { nameCode: true } }
          }
        }
      }
    };

    this.process_Service.getApprovalList(apiPayload).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: () => {
        this.utilityService.openSnackBar('Error fetching approval data.');
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
