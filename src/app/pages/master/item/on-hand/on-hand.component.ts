import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { TabViewModule } from 'primeng/tabview';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { CommonModule } from '@angular/common';
import { ConfirmationService } from 'primeng/api';
import { ItemService } from '../item.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject } from 'rxjs';

@Component({
  selector: 'app-on-hand',
  standalone: true,
  providers: [ConfirmationService],
  imports: [
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    TabViewModule,
    TableModule,
    CardModule,
    CommonModule
  ],
  templateUrl: './on-hand.component.html',
  styleUrls: ['./on-hand.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class OnHandComponent implements OnDestroy {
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
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showItemCoInventory = false;
  showDownloadReport = false;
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

  // Popup dialog properties
  showInventoryDialog = false;
  inventoryDialogData: any = null;

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.itemService.getOnHandInventoryList(finalPayload);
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
    this.showItemCoInventory = permissions.includes('write');
    this.showDownloadReport = permissions.includes('write');
  }

  getData(payload: any) {
    this.itemService.getOnHandInventoryList(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  buildPayload(extra = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'locationId',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...extra,
      include: {
        itemGroup: { select: { nameCode: true } },
        store: { select: { storeName: true } },
        itemSubGroup: { select: { nameCode: true } },
        location: { select: { nameCode: true } },
        stockStatus: { select: { codeValue: true } },
        item: { select: { nameCode: true } },
        inventoryStatus: { select: { codeValue: true } },
        onHandInventorySerial: {
          include: {
            item: { select: { nameCode: true } },
            location: { select: { nameCode: true } },
            inventoryStatus: { select: { codeValue: true } },
            stockStatus: { select: { codeValue: true } },
            store: { select: { storeName: true } }
          }
        },
        onHandInventoryLot: {
          include: {
            location: { select: { nameCode: true } },
            stockStatus: { select: { codeValue: true } },
            item: { select: { nameCode: true } },
            inventoryStatus: { select: { codeValue: true } }
          }
        }
      }
    };
  }

  addData() {
    this.router.navigate(['/master/item/onhand/onhand-form'], {
      info: {
        master: 'onHand',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.itemService.getOnHandInventoryList(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/item/onhand/onhand-form'], {
      info: {
        master: 'onHand',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/item/onhand/onhand-form'], {
      info: {
        master: 'onHand',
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
      message: `Are you sure you want to delete ${idArray.length} inventory record(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.itemService.deleteOnHandInventory(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Inventory record(s) deleted successfully.');
          },
          error: (err) => {
            this.utilityService.openSnackBar(err.error.message);
          }
        });
      }
    });
  }

  downloadReport(payload: any) {
    this.itemService.downloadReport({ download: true }).subscribe(response => {
      // If the API returns a file URL, trigger download
      const url = response?.fileUrl;
      if (url) {
        const link = document.createElement('a');
        link.href = url;
        link.download = '';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        this.utilityService.openSnackBar('Download URL not found.');
      }
    }, error => {
      this.utilityService.openSnackBar(error?.message);
    });
  }

  onShowItemCoInventory(event: any) {
    const selectedRow = event && event.data ? event.data : event;
    if (!selectedRow || !selectedRow.companyId || !selectedRow.itemId) {
      this.utilityService.openSnackBar('Please select a row with companyId and itemId.');
      return;
    }
    const payload: {} = {
      itemId: selectedRow.itemId,
      companyId: selectedRow.companyId
    };
    
    this.itemService.getInventoryItemByCompany(payload).subscribe({
      next: (response) => {
        if (response?.status === 'success' && response?.data) {
          this.inventoryDialogData = response.data;
          this.showInventoryDialog = true;
        } else {
          this.utilityService.openSnackBar('No inventory data found.');
        }
      },
      error: (err) => {
        this.utilityService.openSnackBar(err?.error?.message || 'Error fetching inventory data.');
      }
    });
  }

  closeInventoryDialog() {
    this.showInventoryDialog = false;
    this.inventoryDialogData = null;
  }

  getStatusClass(status: any): string {
    const statusStr = String(status);
    const statusMap: any = {
      'Available': 'status-available',
      'Allocated': 'status-allocated',
      'In-Transit': 'status-in-transit'
    };
    return statusMap[statusStr] || 'status-default';
  }

  getStatusKey(key: any): string {
    return String(key);
  }

  getStatusValue(value: any): any {
    return value as { qty: number; value: number; count: number };
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}