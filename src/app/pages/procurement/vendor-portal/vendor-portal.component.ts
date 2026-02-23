import { Component, ViewEncapsulation, inject, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { UtilityService } from '../../../layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { DropdownModule } from 'primeng/dropdown';
import { DialogModule } from 'primeng/dialog';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { Subject, Observable } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { UomService } from '@/shared/services/uom.service';
import { ProcurementService } from '../procurement.service';

@Component({
  selector: 'app-vendor-portal',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule, ReactiveFormsModule, CommonModule, DropdownModule, DialogModule, FormsModule, TableModule],
  templateUrl: './vendor-portal.component.html',
  styleUrl: './vendor-portal.component.scss',
  encapsulation: ViewEncapsulation.None
})

export class VendorPortalComponent {
  vendorDetail: any;
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private process_Service = inject(ProcurementService);
  private uomService = inject(UomService);
  private formEvents = inject(MasterFormEventsService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  selectedRows: any[] = [];
  tableKey='VENDOR_PORTAL';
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
  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.process_Service.getVendorPortal(finalPayload);
  };

  hasMarketVehicle(userVendor: any[]): boolean {
  return userVendor?.some(item =>
    item?.vendor?.vendorTypes?.some((vt: any) =>
      vt?.type?.codeValue === 'Market Vehicle'
    )
  ) ?? false;
}

  ngOnInit(): void {
    this.vendorDetail = JSON.parse(localStorage.getItem('loginInfo') || '{}');
    if(this.hasMarketVehicle(this.vendorDetail?.userData?.userVendor||[])){
      this.tableKey='BIDDING_LIST';
    }
    this.responseForm = new FormGroup({
      rfqNumber: new FormControl(''),
      rfqDate: new FormControl(''),
      rfqStatus: new FormControl(''),
      remarks: new FormControl(''),
      interested: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    });
    this.getData(this.lastPayload);
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    const apiPayload = this.buildPayload();

    const apiKeyMap: Record<string, keyof ProcurementService> = {
      BIDDING_LIST: 'getVehicleBiddingVendorPortal',
    };

    const apiKey = apiKeyMap[this.tableKey] ?? 'getVendorPortal' as keyof ProcurementService;

    (this.process_Service[apiKey] as (payload: any) => Observable<any>)(apiPayload)
      .subscribe((response:any) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
  }

  buildPayload(extra: any = {}) {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      ...(this.lastPayload.sortBy ? { sortBy: this.lastPayload.sortBy } : {}),
      ...(this.lastPayload.sortOrder ? { sortOrder: this.lastPayload.sortOrder } : {}),
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      vendorId: this.vendorDetail?.userData?.vendorId,
      responded: false,
      include: {
        rfq: true
      },
      ...extra
    };
  }

  showResponseDialog = false;
  private cdr = inject(ChangeDetectorRef);
  responseForm!: FormGroup;
  responseRow: any = null;
  detailedResponse: any = {};

  // --- VENDOR_PORTAL: RFQ items table ---
  itemsTableData: any[] = [];
  showItemsTable = false;

  // --- BIDDING_LIST: Trip details table ---
  biddingTableData: any[] = [];
  showBiddingTable = false;
  equipmentData: any[] = [];
  handlersData: any[] = [];

  uomOptions: any[] = [];

  private resetItemsTable() {
    this.itemsTableData = [];
    this.showItemsTable = false;
  }

  private resetBiddingTable() {
    this.biddingTableData = [];
    this.showBiddingTable = false;
    this.equipmentData = [];
    this.handlersData = [];
  }

  // Check if all table rows have uom, enteredPrice, and remarks filled
  isTableValid(): boolean {
    if (!this.showItemsTable || !(Array.isArray(this.itemsTableData) && this.itemsTableData.length)) return false;
    return this.itemsTableData.every((item: any) =>
      !!item.uom && item.price !== undefined && item.price !== null && item.remarks && item.remarks.trim() !== ''
    );
  }

  // Check if bidding table rows are valid (price and remarks required)
  isBiddingTableValid(): boolean {
    if (!this.showBiddingTable || !this.biddingTableData.length) return false;
    return this.biddingTableData.every((row: any) =>
      row.price !== undefined && row.price !== null && row.price !== '' &&
      row.remarks && row.remarks.trim() !== ''
    );
  }

  onSelectionChange(selected: any) {
    this.selectedRows = Array.isArray(selected) ? selected : (selected ? [selected] : []);
  }

  onResponse() {
    if (!this.selectedRows || this.selectedRows.length === 0) return;
    this.resetItemsTable();
    this.resetBiddingTable();
    const row = Array.isArray(this.selectedRows) ? this.selectedRows[0] : this.selectedRows;
    this.responseRow = row;
    this.responseForm.patchValue({
      rfqNumber: row.rfqNumber ?? '',
      rfqDate: row.rfqDate ?? '',
      rfqStatus: row.rfqStatus ?? '',
      remarks: row.remarks ?? '',
      interested: row.interested ?? '',
    });
    Object.values(this.responseForm.controls).forEach(ctrl => ctrl.updateValueAndValidity());
    this.onInterestedChange(this.responseForm.get('interested')?.value);
    this.showResponseDialog = true;
    this.cdr.detectChanges();
  }

  onCloseResponseDialog() {
    this.showResponseDialog = false;
  }

  onSubmitResponse() {
    if (this.responseForm.invalid) return;
    const formValue = this.responseForm.getRawValue();
    const rfqId = this.responseRow?.rfqId;
    const tripId = this.responseRow?.tripId;
    let id = rfqId;
    let payload: any = {};

    if (this.tableKey === 'BIDDING_LIST') {
      id = tripId;
      const biddingRow = this.biddingTableData[0] || {};
      payload = {
        interested: formValue.interested,
        price: biddingRow.price,
        remarks: biddingRow.remarks,
        vendorId: this.responseRow?.supplierInfo?.vendorId,
      };
    } else {
      if (!rfqId) {
        this.utilityService.openSnackBar('RFQ ID not found!');
        return;
      }

      const responseParty = this.itemsTableData.map(item => {
        const { uomId, ...rest } = item;
        return rest;
      });

      payload = {
        ...this.responseRow,
        ...formValue,
        vendorId: this.responseRow?.vendorId,
        responseParty
      };
    }

    const apiKeyMap: Record<string, keyof typeof this.process_Service> = {
      BIDDING_LIST: 'vendorVehicleBiddingShowInterest',
    };

    const apiKey = (apiKeyMap[this.tableKey] ?? 'vendorShowInterest') as keyof typeof this.process_Service;

    (this.process_Service[apiKey] as CallableFunction)(id, payload).subscribe({
      next: (res: any) => {
        this.utilityService.openSnackBar('Response submitted!');
        this.showResponseDialog = false;
        this.getData(this.lastPayload);
        this.router.navigate(['procurement/vendor-portal']);
      },
      error: (err: any) => {
        this.utilityService.openSnackBar('Failed to submit response!');
      }
    });
  }

  setAllUomValue: any = null;

  onSetAllUom(uom: any) {
    if (uom) {
      this.itemsTableData.forEach(item => item.uom = uom);
    }
  }

  showlastResponseDateError(): boolean {
    const lastResponseDate = this.detailedResponse?.lastResponseDate;
    if (!lastResponseDate) return false;
    const lastDate = new Date(lastResponseDate);
    const currentDate = new Date();
    return currentDate > lastDate;
  }

  getScoreRanking(row: any): void {
    const payload = {
      rfqId: this.responseRow?.rfqId,
      itemId: row.itemId,
      price: row.price
    }
    this.process_Service.getScoreRanking(payload).subscribe({
      next: (res: any) => {
        row.scoreRanking = res?.data?.rank || 0;
      },
      error: (err: any) => {
        this.utilityService.openSnackBar('Failed to fetch score ranking!');
      }
    });
  }

  onInterestedChange(value: boolean) {
    if (value === true) {
      if (this.tableKey === 'BIDDING_LIST' && this.responseRow?.tripId) {
        const tripId = this.responseRow?.tripId;
        const vendorId = this.responseRow?.supplierInfo?.vendorId;
        (this.process_Service['getVehicleBiddingRfqDetails'] as CallableFunction)(tripId, vendorId).subscribe({
          next: (res: any) => {
            const data = res?.data || {};
            this.detailedResponse = data;
            // Build a single-row table from trip details
            this.biddingTableData = [{
              tripNumber: data.tripNumber,
              source: data.source,
              via: data.via,
              destination: data.destination,
              mode: data.mode,
              vehicleType: data.vehicleType,
              price: data.supplierResponse?.price ?? null,
              remarks: data.supplierResponse?.remarks ?? '',
            }];
            this.showBiddingTable = true;
              this.equipmentData = data.equipment || [];
              this.handlersData = data.handlers || [];
          },
          error: (err: any) => {
            this.utilityService.openSnackBar('Failed to fetch trip details!');
            this.showBiddingTable = false;
          }
        });
      } else if (this.tableKey !== 'BIDDING_LIST' && this.responseRow?.rfqId) {
        const rfqId = this.responseRow?.rfqId;
        const vendorId = this.responseRow?.vendorId;
        (this.process_Service['getVendorPortalRfqDetails'] as CallableFunction)(rfqId, vendorId).subscribe({
          next: (res: any) => {
            this.detailedResponse = res?.data || {};
            if (res?.data?.items) {
              this.itemsTableData = res.data.items.map((item: any) => ({ ...item }));
              this.showItemsTable = true;
            }
          },
          error: (err: any) => {
            this.utilityService.openSnackBar('Failed to fetch RFQ details!');
            this.showItemsTable = false;
          }
        });
        this.uomService.getUomOptions().subscribe(res => {
          this.uomOptions = Array.isArray(res?.data) ? res.data : (res?.data?.data || []);
        });
      }
    } else {
      this.resetItemsTable();
      this.resetBiddingTable();
    }
  }
}