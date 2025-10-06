import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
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
import { StockTransferFormComponent } from './stock-transfer-form.component';

@Component({
  selector: 'app-stock-transfer',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule, CommonModule, StockTransferFormComponent],
  templateUrl: './stock-transfer.component.html',
  styleUrl: './stock-transfer.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class StockTransferComponent implements OnDestroy {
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
  showStockForm = false;
  selectedRow: any = null;
  formMode: 'add' | 'edit' | 'dispatch' | 'receive' = 'add';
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

  exportFn = (payload: any) => this.itemService.getItem(payload);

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
    // If selection is part of payload, update selectedRow
    if (payload.selectedRow) {
      this.selectedRow = payload.selectedRow;
    }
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
        "status": {
          "select": { "codeValue": true }
        },
        "lines": {
          "include": {
            "stockStatus": { "select": { "codeValue": true } },
            "uom": { "select": { "codeValue": true } },
            "item": { "select": { "itemName": true } }
          }

        }

      }
    };

    this.itemService.getStockTransfers(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  onAdd() {
    this.formMode = 'add';
    this.selectedRow = null;
    this.showStockForm = true;
  }


  onEdit(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    console.log('onEdit row.id:', row.id);
    // Ensure item list is loaded before showing form
    const formComponent = (window as any).stockTransferFormComponentRef;
    if (formComponent && formComponent.optionsMap && (!formComponent.optionsMap['itemId'] || formComponent.optionsMap['itemId'].length === 0)) {
      formComponent.itemService.getItem({
        page: 1,
        limit: 100,
        include: {
          itemGroup: { select: { itemGroupName: true } },
          itemSubGroup: { select: { itemSubGroupName: true } }
        }
      }).subscribe((res: any) => {
        formComponent.optionsMap['itemId'] = res?.data?.data || [];
        // Now show the form
        const mappedLines = (row.lines || []).map((line: any) => {
          // Find item by code or id
          const itemOptions = formComponent.optionsMap['itemId'] || [];
          let item = itemOptions.find((itm: any) => itm.itemCode === line.itemCode || itm.id === line.itemId);
          return {
            ...line,
            itemName: item?.id || line.itemId || '',
            itemId: line.itemCode || line.itemId || '',
            itemGroupId: line.itemGroup?.id || line.itemGroupId,
            itemSubGroupId: line.itemSubGroup?.id || line.itemSubGroupId,
            stockStatusId: line.stockStatus?.id || line.stockStatusId,
            uomId: line.uom?.id || line.uomId
          };
        });
        this.formMode = 'edit';
        this.selectedRow = { ...row, id: row.id, lines: mappedLines };
        this.showStockForm = true;
      });
    } else {
      // Map dropdown fields in lines to id for PrimeNG prefill
      const formComponent = (window as any).stockTransferFormComponentRef;
      const itemOptions = formComponent?.optionsMap?.['itemId'] || [];
      const mappedLines = (row.lines || []).map((line: any) => {
        let item = itemOptions.find((itm: any) => itm.itemCode === line.itemCode || itm.id === line.itemId);
        return {
          ...line,
          itemName: item?.id || line.itemId || '',
          itemId: line.itemCode || line.itemId || '',
          itemGroupName: line.itemGroupName,
          itemSubGroupName: line.itemSubGroupName,
          itemGroupId: line.itemGroup?.id || line.itemGroupId,
          itemSubGroupId: line.itemSubGroup?.id || line.itemSubGroupId,
          stockStatusId: line.stockStatus?.id || line.stockStatusId,
          uomId: line.uom?.id || line.uomId
        };
      });
      this.formMode = 'edit';
      this.selectedRow = { ...row, id: row.id, lines: mappedLines };
      this.showStockForm = true;
    }
  }

  onDispatch() {
    if (!this.selectedRow) return;
    console.log('onDispatch selectedRow.id:', this.selectedRow.id);
    // Map dropdown fields in lines to id for PrimeNG prefill
    const formComponent = (window as any).stockTransferFormComponentRef;
    const itemOptions = formComponent?.optionsMap?.['itemId'] || [];
    const mappedLines = (this.selectedRow.lines || []).map((line: any) => {
      let item = itemOptions.find((itm: any) => itm.itemCode === line.itemCode || itm.id === line.itemId);
      return {
        ...line,
        itemName: item?.id || line.itemId || '',
        itemId: line.itemCode || line.itemId || '',
        itemGroupId: line.itemGroup?.id || line.itemGroupId,
        itemSubGroupId: line.itemSubGroup?.id || line.itemSubGroupId,
        stockStatusId: line.stockStatus?.id || line.stockStatusId,
        uomId: line.uom?.id || line.uomId
      };
    });
    this.formMode = 'dispatch';
    this.selectedRow = { ...this.prepareModelWithDates(this.selectedRow), id: this.selectedRow.id, lines: mappedLines };
    this.showStockForm = true;
  }

  onReceive() {
    if (!this.selectedRow) return;
    console.log('onReceive selectedRow.id:', this.selectedRow.id);
    // Map dropdown fields in lines to id for PrimeNG prefill
    const formComponent = (window as any).stockTransferFormComponentRef;
    const itemOptions = formComponent?.optionsMap?.['itemId'] || [];
    const mappedLines = (this.selectedRow.lines || []).map((line: any) => {
      let item = itemOptions.find((itm: any) => itm.itemCode === line.itemCode || itm.id === line.itemId);
      return {
        ...line,
        itemName: item?.id || line.itemId || '',
        itemId: line.itemCode || line.itemId || '',
        itemGroupId: line.itemGroup?.id || line.itemGroupId,
        itemSubGroupId: line.itemSubGroup?.id || line.itemSubGroupId,
        stockStatusId: line.stockStatus?.id || line.stockStatusId,
        uomId: line.uom?.id || line.uomId
      };
    });
    this.formMode = 'receive';
    this.selectedRow = { ...this.prepareModelWithDates(this.selectedRow), id: this.selectedRow.id, lines: mappedLines };
    this.showStockForm = true;
  }

  /**
   * Converts all date string fields in the row to Date objects for PrimeNG Calendar.
   * Adjust the field names as per your actual date fields.
   */
  prepareModelWithDates(row: any): any {
    if (!row) return row;
    const dateFields = ['transferDate', 'dispatchDate', 'receiveDate']; // Add all date field names here
    const newRow = { ...row };
    for (const key of dateFields) {
      if (newRow[key] && typeof newRow[key] === 'string') {
        const parsed = new Date(newRow[key]);
        if (!isNaN(parsed.getTime())) {
          newRow[key] = parsed;
        }
      }
    }
    return newRow;
  }

  closeStockForm() {
    this.showStockForm = false;
    this.formMode = 'add';
    this.selectedRow = null;
    this.getData(this.lastPayload); // <-- Add this line to reload table data!

  }

  onStockFormClose() {
    this.showStockForm = false;
    this.formMode = 'add';
    this.selectedRow = null;
    this.getData(this.lastPayload); // Reload table data after form closes
  }

  confirmDelete(ids: string[] | string) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one row to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} stock transfer(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.itemService.deleteStockTransfers(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('stock transfer(s) deleted successfully.');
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
