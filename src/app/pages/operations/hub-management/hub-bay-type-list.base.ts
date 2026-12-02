import { DestroyRef, Directive, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import type { ColDef } from 'ag-grid-community';
import {
  HubCnInvTransactionSearchPayload,
  HubManagementService,
  buildBayTransferTypeTransactionPayload
} from './hub.service';

@Directive()
export abstract class HubBayTypeListBase implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly hubService = inject(HubManagementService);
  private readonly destroyRef = inject(DestroyRef);

  protected abstract readonly bayTypeCodeValue: string;

  readonly tableKey = 'BAY-TRANSFER';
  readonly rowData = signal<Record<string, unknown>[]>([]);
  readonly totalItems = signal<number>(0);

  lastPayload: HubCnInvTransactionSearchPayload = {
    page: 1,
    limit: 50,
    sortBy: 'eventDate',
    sortOrder: 'desc'
  };

  moduleName = '';
  componentName = '';
  columnDefs: ColDef[] = [];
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

  exportFn = (payload: Partial<HubCnInvTransactionSearchPayload>) =>
    this.hubService.searchHubCnInvTransactions(
      buildBayTransferTypeTransactionPayload(this.bayTypeCodeValue, payload)
    );

  ngOnInit(): void {
    this.route.queryParams.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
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

    this.lastPayload = buildBayTransferTypeTransactionPayload(this.bayTypeCodeValue);
    this.getData(this.lastPayload);
  }

  onTablePayload(payload: Partial<HubCnInvTransactionSearchPayload>): void {
    this.lastPayload = buildBayTransferTypeTransactionPayload(this.bayTypeCodeValue, payload);
    this.getData(this.lastPayload);
  }

  getData(payload: Partial<HubCnInvTransactionSearchPayload>): void {
    const apiPayload = buildBayTransferTypeTransactionPayload(this.bayTypeCodeValue, payload);
    this.hubService
      .searchHubCnInvTransactions(apiPayload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((response) => {
        this.rowData.set(response?.data?.data || []);
        this.totalItems.set(response?.data?.totalRecords || response?.data?.totalCount || 0);
      });
  }
}
