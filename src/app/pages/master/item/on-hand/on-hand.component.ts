import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { ItemService } from '../item.service';  // service stays the same
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { Subject } from 'rxjs';

@Component({
  selector: 'app-on-hand',  // changed selector
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './on-hand.component.html',  // changed template path
  styleUrls: ['./on-hand.component.scss'],  // changed style path
  encapsulation: ViewEncapsulation.None
})
export class OnHandComponent implements OnDestroy {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private itemService = inject(ItemService);  // service stays same
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 15, search: '', sortBy: '', sortOrder: '' };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  showItemCoInventory = false;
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

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.itemService.getOnHandInventoryList(finalPayload);
  };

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
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
    this.showItemCoInventory = permissions.includes('write');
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
      message: `Are you sure you want to delete ${idArray.length} inventory record(s)?`,  // updated message
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.itemService.deleteOnHandInventory(idArray).subscribe({  // changed service method
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Inventory record(s) deleted successfully.');  // updated message
          },
          error: (err) => {
            this.utilityService.openSnackBar(err.error.message);
          }
        });
      }
    });
  }

  onShowItemCoInventory(event: any) {
    // Get selected row from event
    // const selectedRow = event && event.data ? event.data : event;
    // if (!selectedRow || !selectedRow.companyId || !selectedRow.itemId) {
    //   this.utilityService.openSnackBar('Please select a row with companyId and itemId.');
    //   return;
    // }
    // const payload = {
    //   companyId: selectedRow.companyId,
    //   itemId: selectedRow.itemId
    // };
    // this.itemService.getInventoryItemByCompany(payload.companyId).subscribe({
    //   next: (response) => {
    //     const count = response?.data?.length || 0;
    //     this.utilityService.openSnackBar(`Found ${count} inventory item(s) for company and item.`);
    //     // Optionally, handle response data here
    //   },
    //   error: (err) => {
    //     this.utilityService.openSnackBar(err?.error?.message || 'Failed to fetch inventory items.');
    //   }
    // });
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
