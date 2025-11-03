import { UtilityService } from '@/layout/service/utility.service';
import { BookingService } from '@/pages/booking-request/services/booking.service';
import { MasterDataService } from '@/pages/booking-request/services/master-data.service';
import { ConfigService } from '@/pages/master/config/config.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { TooltipModule } from 'primeng/tooltip';
import { Subject, takeUntil } from 'rxjs';
import type { ColDef } from 'ag-grid-community';

@Component({
  selector: 'app-consignment-note',
   templateUrl: './consignment-note.component.html',
  styleUrl: './consignment-note.component.scss',
  imports: [
    CommonModule,
    MasterListComponent,
    ButtonModule,
    ConfirmDialogModule,
    TooltipModule
  ],
  providers: [ConfirmationService],
 
})
export class ConsignmentNoteComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private config_Service = inject(ConfigService);
  private roleManagementService = inject(RoleManagementService);
  private masterDataService = inject(MasterDataService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
  selectedRow: any = null;
 
  showView = false;
  showAdd = false;
  showEdit = false;
  showDelete = false;
   showConfirmCn = true;
  moduleName = '';
  componentName = '';
  columnDefs: ColDef[] = []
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
  exportFn = (payload: any) => this.config_Service.getJob(payload);
  constructor(private route: ActivatedRoute) { }

  ngOnInit(): void {
    // First try to get from query params
    this.route.queryParams.subscribe((params: any) => {
      console.log(params, 'params');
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
    
    };
    this.masterDataService.getAllConsignmentNotes(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['operations/cn-management/create'], {
      info: {
        master: 'CN',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }
  async confirmCn(row: any) {
  if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    // Before calling api, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    console.log(selected?.id, 'row');
     this.masterDataService.confirmCn(selected?.id).subscribe(response => {
      if(response && response['status'] === 'success'){
        this.utilityService.openSnackBar('CN confirmed successfully.');
        this.getData(this.lastPayload);
      }
    }); 
  }
  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    console.log(selected, 'row');
    this.router.navigate(['operations/cn-management/edit'], {
      info: {
        master: 'CN',
        initialValue: selected,
        returnUrl: this.router.url
      },
       queryParams: { 
        mode: 'edit', 
        id: selected.id 
      } 
    });
  }

  async confirmDelete(selectedIds: string[]) {
    if (!selectedIds || selectedIds.length === 0) {
      this.utilityService.openSnackBar('Please select rows to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${selectedIds.length} selected CN(s)?`,
      header: 'Confirm Delete',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.deleteData(selectedIds);
      }
    });
  }

  private deleteData(selectedIds: string[]) {
    // Implement actual delete logic here
    console.log('Delete CNs:', selectedIds);
    // You can call a service method to delete the records
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
