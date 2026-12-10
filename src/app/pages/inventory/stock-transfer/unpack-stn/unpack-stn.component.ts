import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  ViewEncapsulation,
  inject
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import type { ColDef, GridOptions } from 'ag-grid-community';

import { INTERNAL_STOCK_TRANSFER_ENDPOINTS } from '@/apiEndPoint';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { RoleManagementService } from '@/shared/services/role-management.service';
import {
  StockTransferSearchPayload,
  StockTransferService,
  UnpackStnListRecord
} from '../stock-transfer.service';

const UNPACK_STN_SEARCH_INCLUDE = {
  itemGroup: {
    select: {
      nameCode: true
    }
  },
  fromStore: {
    select: {
      storeName: true
    }
  },
  toStore: {
    select: {
      storeName: true
    }
  },
  fromLocation: {
    select: {
      branchName: true
    }
  },
  toLocation: {
    select: {
      branchName: true
    }
  },
  status: {
    select: {
      codeValue: true
    }
  },
  lines: {
    include: {
      stockStatus: {
        select: {
          nameCode: true
        }
      },
      inventoryStatus: {
        select: {
          nameCode: true
        }
      },
      item: {
        select: {
          itemName: true,
          nameCode: true,
          serialNumber: true
        }
      },
      itemSubGroup: {
        select: {
          nameCode: true
        }
      },
      internalStockSerial: true
    }
  }
};

@Component({
  selector: 'app-unpack-stn',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ConfirmationService],
  imports: [CommonModule, MasterListComponent, ConfirmDialogModule],
  templateUrl: './unpack-stn.component.html',
  styleUrl: './unpack-stn.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class UnpackStnComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly stockService = inject(StockTransferService);
  private readonly roleManagementService = inject(RoleManagementService);
  private readonly utilityService = inject(UtilityService);
  private readonly translationService = inject(TranslationService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy$ = new Subject<void>();

  readonly t = this.translationService.translate.bind(this.translationService);
  readonly tableKey = 'UNPACK-STN';
  readonly printConfig = {
    endPoint: INTERNAL_STOCK_TRANSFER_ENDPOINTS.GET_DETAIL,
    print: true
  };

  rowData: UnpackStnListRecord[] = [];
  totalItems = 0;
  lastPayload: StockTransferSearchPayload = {
    page: 1,
    limit: 25,
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  };

  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;

  moduleName = '';
  componentName = '';
  selectedRow: UnpackStnListRecord | UnpackStnListRecord[] | null = null;

  columnDefs: ColDef[] = [
    {
      field: 'stnNo',
      headerName: this.t('label.stnNo', 'STN No')
    },
    {
      field: 'stockTransferDate',
      headerName: this.t('label.stockTransferDate', 'Stock Transfer Date'),
      isDateTime: true
    } as ColDef,
    {
      field: 'pickedAt',
      headerName: this.t('label.pickDate', 'Pick Date & Time'),
      isDateTime: true
    } as ColDef,
    {
      field: 'itemGroup.nameCode',
      headerName: this.t('label.itemGroup', 'Item Group')
    },
    {
      field: 'fromLocation.branchName',
      headerName: this.t('label.fromLocation', 'From Location')
    },
    {
      field: 'fromStore.storeName',
      headerName: this.t('label.fromStore', 'From Store')
    },
    {
      field: 'toLocation.branchName',
      headerName: this.t('label.toLocation', 'To Location')
    },
    {
      field: 'toStore.storeName',
      headerName: this.t('label.toStore', 'To Store')
    },
    {
      field: 'status.codeValue',
      headerName: this.t('label.status', 'Status')
    },
    {
      field: 'remarks',
      headerName: this.t('label.remarks', 'Remarks')
    },
    {
      field: 'reason',
      headerName: this.t('label.reason', 'Reason')
    },
    {
      field: 'lines',
      headerName: this.t('label.lineItems', 'Line Items'),
      isNested: true,
      sortable: false,
      nestedHeaders: [
        { field: 'item.itemName', headerName: this.t('label.item', 'Item Name') },
        { field: 'item.nameCode', headerName: this.t('label.itemCode', 'Item Code') },
        { field: 'itemSubGroup.nameCode', headerName: this.t('label.itemSubGroup', 'Item Sub Group') },
        { field: 'stockStatus.nameCode', headerName: this.t('label.stockStatus', 'Stock Status') },
        { field: 'inventoryStatus.nameCode', headerName: this.t('label.inventoryStatus', 'Inventory Status') },
        { field: 'requestedQty', headerName: this.t('label.reqQtyShort', 'Req Qty') },
        { field: 'packedQty', headerName: this.t('label.packedQtyShort', 'Packed') },
        { field: 'unpackedQty', headerName: this.t('label.unpackedTotalQty', 'Unpacked Qty') },
        { field: 'uom', headerName: this.t('label.uom', 'UOM') },
        { field: 'pickRemarks', headerName: this.t('label.pickRemarks', 'Pick Remarks') }
      ],
      valueFormatter: (params) => {
        const count = Array.isArray(params.value) ? params.value.length : 0;
        return `${count} ${this.t('label.items', 'items')}`;
      }
    } as ColDef
  ];

  defaultColDef: ColDef = {
    resizable: true,
    editable: false,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150
  };

  gridOptions: GridOptions = {
    rowSelection: {
      mode: 'singleRow'
    }
  };

  exportFn = (payload: Partial<StockTransferSearchPayload>) => {
    const finalPayload = this.buildPayload(payload);
    return this.stockService.getStockTransfers(finalPayload);
  };

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe((params) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
      this.setToolbarPermissions();
    });

    this.getData(this.lastPayload);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  setToolbarPermissions(): void {
    const permissions = this.roleManagementService.getPermissionsForComponent(
      this.moduleName,
      this.componentName
    );
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = false;
    this.cdr.markForCheck();
  }

  onTablePayload(
    payload: Partial<StockTransferSearchPayload> & {
      selectedRow?: UnpackStnListRecord | UnpackStnListRecord[] | null;
    }
  ): void {
    const { selectedRow, ...searchPayload } = payload;
    this.lastPayload = { ...this.lastPayload, ...searchPayload };
    if (selectedRow !== undefined) {
      this.selectedRow = selectedRow;
    }
    this.getData(this.lastPayload);
  }

  buildPayload(extra: Partial<StockTransferSearchPayload> = {}): StockTransferSearchPayload {
    const searchVal = extra.search ?? this.lastPayload.search;
    const mergedFilters: Record<string, unknown> = {
      ...(this.lastPayload.filters || {}),
      ...(extra.filters || {}),
      status: {
        codeValue: {
          equals: 'Unpacked',
          mode: 'insensitive'
        }
      }
    };

    return {
      page: extra.page ?? this.lastPayload.page ?? 1,
      limit: extra.limit ?? this.lastPayload.limit ?? 25,
      ...(searchVal
        ? { search: typeof searchVal === 'string' ? { name: searchVal } : searchVal }
        : {}),
      sortBy: extra.sortBy || this.lastPayload.sortBy || 'createdAt',
      sortOrder: extra.sortOrder || this.lastPayload.sortOrder || 'desc',
      filters: mergedFilters,
      include: UNPACK_STN_SEARCH_INCLUDE
    };
  }

  getData(payload: Partial<StockTransferSearchPayload> = {}): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.stockService
      .getStockTransfers(this.buildPayload())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const rows = response?.data?.data ?? [];
          this.rowData = Array.isArray(rows) ? rows : [];
          this.totalItems =
            response?.data?.totalRecords ??
            response?.data?.total ??
            response?.data?.count ??
            this.rowData.length;
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.rowData = [];
          this.totalItems = 0;
          this.utilityService.showError(
            err?.error?.message ||
              err?.message ||
              this.t('errorMessages.failedToLoadUnpackStnList', 'Failed to load Unpack STN list.')
          );
          this.cdr.markForCheck();
        }
      });
  }

  addData(): void {
    this.router.navigate(['/inventory/stock-transfer/unpack-stn/form'], {
      state: {
        info: {
          master: 'unpack-stn',
          initialValue: {},
          returnUrl: this.router.url,
          viewOnly: false
        }
      }
    });
  }

  editData(row: UnpackStnListRecord | UnpackStnListRecord[] | null | undefined): void {
    const selected = this.resolveSingleRow(row);
    if (!selected?.id) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectRowToEdit', 'Please select a row to edit.')
      );
      return;
    }

    this.navigateToForm(selected, false);
  }

  viewData(row: UnpackStnListRecord | UnpackStnListRecord[] | null | undefined): void {
    if (!row) {
      this.getData(this.lastPayload);
      return;
    }

    const selected = this.resolveSingleRow(row);
    if (!selected?.id) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectRowToView', 'Please select a row to view.')
      );
      return;
    }

    this.navigateToForm(selected, true);
  }

  private resolveSingleRow(
    row: UnpackStnListRecord | UnpackStnListRecord[] | null | undefined
  ): UnpackStnListRecord | null {
    const raw = row ?? this.selectedRow;
    if (!raw) return null;
    if (Array.isArray(raw)) {
      return raw.length === 1 ? raw[0] : null;
    }
    return raw;
  }

  private navigateToForm(selected: UnpackStnListRecord, viewOnly: boolean): void {
    this.router.navigate(['/inventory/stock-transfer/unpack-stn/form'], {
      queryParams: {
        id: selected.id,
        ...(viewOnly ? { viewOnly: 'true' } : {})
      },
      state: {
        info: {
          master: 'unpack-stn',
          stnId: selected.id,
          stnNo: selected.stnNo || selected.id,
          initialValue: {
            id: selected.id,
            stnNo: selected.stnNo || ''
          },
          returnUrl: this.router.url,
          viewOnly
        }
      }
    });
  }
}
