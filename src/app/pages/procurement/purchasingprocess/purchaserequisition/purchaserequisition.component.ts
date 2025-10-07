import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { PurchasingprocessService } from '../purchasingprocess.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { Subject } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';

@Component({
  selector: 'app-purchaserequisition',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './purchaserequisition.component.html',
  styleUrl: './purchaserequisition.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class PurchaserequisitionComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private process_Service = inject(PurchasingprocessService);
  private formEvents = inject(MasterFormEventsService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
  selectedRows: any[] = [];
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showAddRfq = true;
  enableAddRfq = false;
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
  exportFn = (payload: any) => this.process_Service.getPurchaseRequisition(payload);
  constructor(private route: ActivatedRoute) { }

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
    // Handle both selectedRows (array) and selectedRow (single object)
    // if (payload.selectedRows) {
    //   this.selectedRows = payload.selectedRows;
    // } else if (payload.selectedRow) {
    //   this.selectedRows = [payload.selectedRow];
    // } else {
    //   this.selectedRows = [];
    // }
    // this.enableAddRfq = this.selectedRows.length === 1;
  }
  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
    this.showAddRfq = permissions.includes('write');
  }

  getData(payload: any) {
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        userDepartment: { select: { code: true } },
        priority: { select: { codeValue: true } },
        requiredBranch: {
          select: {
            location: { select: { branchCode: true } }
          }
        }, purchaseRequisitionDetails: {
          include: {
            uom: { select: { codeValue: true } },
            itemList: { select: { itemGroup: { select: { itemGroupCode: true } }, itemCode: true } },
            preferredVendor: { select: { code: true } }
          }
        }
      }
    };
    this.process_Service.getPurchaseRequisition(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/procurement/purchasingprocess/purchaserequisition/purchaserequisition-form'], {
      info: {
        master: 'purchaserequisition',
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
    console.log(selected, 'row');
    this.router.navigate(['/procurement/purchasingprocess/purchaserequisition/purchaserequisition-form'], {
      info: {
        master: 'purchaserequisition',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one purchase requisition to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} purchase requisition(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.process_Service.deletePurchaseRequisition(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Purchase requisition(s) deleted successfully.');
          },
          error: (err) => {
            this.utilityService.openSnackBar('Error deleting purchase requisition(s).');
          }
        });
      },
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
  onAddRfq() {
    if (!this.selectedRows || this.selectedRows.length !== 1) {
      this.utilityService.openSnackBar('Please select exactly one row to create RFQ.');
      return;
    }
    const selected = this.selectedRows[0];
    const purchaseRequisitionId = selected.id;
    const purchaseRequisitionCode = selected.purchaseRequisitionCode;
    this.router.navigate(['/procurement/purchasingprocess/rfq/rfq-form'], {
      info: {
        master: 'rfq',
        initialValue: { purchaseRequisitionId, purchaseRequisitionCode },
        returnUrl: this.router.url
      }
    });
  }
  onSelectionChange(selectedRow: any) {
    this.selectedRows = selectedRow ? [selectedRow] : [];
    this.enableAddRfq = this.selectedRows.length === 1;
  }

}
