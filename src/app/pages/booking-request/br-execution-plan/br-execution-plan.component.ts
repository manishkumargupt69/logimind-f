import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil, Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import { MasterListComponent } from '@/shared/master-list.component';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import type { ColDef } from 'ag-grid-community';
import { UtilityService } from '@/layout/service/utility.service';
import { ConfigService } from '@/pages/master/config/config.service';

import { RoleManagementService } from '@/shared/services/role-management.service';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { BookingService } from '../services/booking.service';
import { ServiceJobsDialogComponent } from '@/shared/components/service-jobs-dialog/service-jobs-dialog.component';
import { MasterDataService } from '../services/master-data.service';

@Component({
  selector: 'app-br-execution-plan',
 imports: [
    CommonModule,
    MasterListComponent,
    ButtonModule,
    TooltipModule,
    ConfirmDialogModule,
  ],
  providers: [ConfirmationService],
  templateUrl: './br-execution-plan.component.html',
  styleUrl: './br-execution-plan.component.scss'
})
export class BrExecutionPlanComponent {
 selectedRow: any = null;
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private config_Service = inject(ConfigService);
  private bookingService = inject(BookingService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 15, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showConfirmBr = true;
  showView = false;
  showAddLabel = "Create BR";
  showEditLabel = "Edit BR";
  showDeleteLabel = "Delete BR";
  showViewLabel = "View BR";
  
  // Service Jobs Dialog
  serviceJobsDialogVisible = false;
  moduleName = '';
  componentName = '';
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
  exportFn = (payload: any) => this.config_Service.getJob(payload);
  constructor(private route: ActivatedRoute ,  private masterDataService: MasterDataService,) { }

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
    "select": {
    "bookingNo": true,
    "servingBranch":{"select":{"branchName":true,"branchCode":true}},
    "deliveryBranch":{"select":{"branchName":true,"branchCode":true}},
    "customerName": true,
    "customerCode": true,
    "brStatus": {
      "select": {
        "codeValue": true
      }
    },
    "BookingService": {
      "select": {
        "service": {
          "select": {
            "serviceCode": true,
            "description": true,
            "serviceName": {
              "select": {
                "codeValue": true
              }
            },
            "SubService": {
              "select": {
                "id": true,
                "name": true,
                "description": true,
                "JobMaster": {
                  "select": {
                    "status":true,
                    "jobCode": true,
                    "jobName": {
                      "select": {
                        "codeValue": true
                      }
                    },
                    "instructions": true,
                    "descriptions": true,
                    "TaskMaster": {
                      "select": {
                        "id": true,
                        "name": true,
                        "descriptions": true,
                        "title": true,
                        "sequence": true,
                        "mandatory": true
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
};



    this.bookingService.getAllBookingExecutionPlan(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['operations/booking-request/create'], {
      info: {
        master: 'BR',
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
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
   
   this.router.navigate(['operations/booking-request/create'], {
      info: {
        master: 'BR',
        initialValue: selected,
        returnUrl: this.router.url
      },
      queryParams: { 
        mode: 'edit', 
        id: selected.id 
      } 
    });
      
  
 
   
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one BR to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} Br(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.bookingService.deleteBooking(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('BR(s) deleted successfully.');
          },
          error: (err) => {
            this.utilityService.openSnackBar('Error deleting Br(s).');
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
