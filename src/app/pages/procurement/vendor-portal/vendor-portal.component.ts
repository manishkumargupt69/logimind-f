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
import { CheckboxModule } from 'primeng/checkbox';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { Subject, Observable } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { FormsModule } from '@angular/forms';
import { TableModule } from 'primeng/table';
import { UomService } from '@/shared/services/uom.service';
import { ProcurementService } from '../procurement.service';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-vendor-portal',
  standalone: true,
  providers: [ConfirmationService],
  imports: [
    MasterListComponent, ConfirmDialogModule, ReactiveFormsModule, CommonModule,
    ButtonModule, DropdownModule, DialogModule, FormsModule, TableModule, CheckboxModule
  ],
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
  private cdr = inject(ChangeDetectorRef);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: 'tripNumber', sortOrder: 'desc' };
  selectedRows: any[] = [];
  tableKey = 'VENDOR_PORTAL';
  columnDefs = [];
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

  // --- Dialog state ---
  showResponseDialog = false;
  responseForm!: FormGroup;
  responseRow: any = null;
  detailedResponse: any = {};

  // --- VENDOR_PORTAL: RFQ items table ---
  itemsTableData: any[] = [];
  showItemsTable = false;

  // --- BIDDING_LIST state ---
  showBiddingTable = false;
  bidType: string = '';          // 'VEHICLE' | 'HANDLER' | 'EQUIPMENT'
  bidDetailData: any = null;
  detailResponseItems: any[] = []; // for HANDLER and EQUIPMENT details
  vehiclePrice: number | null = null;
  vehicleRemarks: string = '';

  uomOptions: any[] = [];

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
    if (this.hasMarketVehicle(this.vendorDetail?.userData?.userVendor || [])) {
      this.tableKey = 'BIDDING_LIST';
    }
    this.responseForm = new FormGroup({
      rfqNumber: new FormControl(''),
      rfqDate: new FormControl(''),
      rfqStatus: new FormControl(''),
      remarks: new FormControl(''),
      remark: new FormControl(''),  // top-level remark for BIDDING_LIST
      interested: new FormControl(null, { nonNullable: false, validators: [Validators.required] }),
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
      .subscribe((response: any) => {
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
      include: { rfq: true },
      ...extra
    };
  }

  private resetItemsTable() {
    this.itemsTableData = [];
    this.showItemsTable = false;
  }

  private resetBiddingState() {
    this.showBiddingTable = false;
    this.bidDetailData = null;
    this.bidType = '';
    this.detailResponseItems = [];
    this.vehiclePrice = null;
    this.vehicleRemarks = '';
  }

  isTableValid(): boolean {
    if (!this.showItemsTable || !(Array.isArray(this.itemsTableData) && this.itemsTableData.length)) return false;
    return this.itemsTableData.every((item: any) =>
      !!item.uom && item.price !== undefined && item.price !== null && item.remarks && item.remarks.trim() !== ''
    );
  }

  canSubmitBid(): boolean {
    const interested = this.responseForm.get('interested')?.value;
    if (interested === null || interested === undefined || interested === '') return false;
    if (!interested) return true; // Not interested — can always submit
    // Interested = true checks
    if (this.bidType === 'VEHICLE') {
      return (this.vehiclePrice !== null && this.vehiclePrice !== undefined && this.vehiclePrice >= 0)
        && !!this.vehicleRemarks?.trim();
    }
    // HANDLER / EQUIPMENT: allow submit even if some rows empty (non-mandatory per spec)
    return true;
  }

  onSelectionChange(selected: any) {
    this.selectedRows = Array.isArray(selected) ? selected : (selected ? [selected] : []);
  }

  onResponse() {
    if (!this.selectedRows || this.selectedRows.length === 0) return;
    this.resetItemsTable();
    this.resetBiddingState();

    const row = Array.isArray(this.selectedRows) ? this.selectedRows[0] : this.selectedRows;
    this.responseRow = row;

    this.responseForm.patchValue({
      rfqNumber: row.rfqNumber ?? '',
      rfqDate: row.rfqDate ?? '',
      rfqStatus: row.rfqStatus ?? '',
      remarks: row.remarks ?? '',
      remark: '',
      interested: null,
    });
    Object.values(this.responseForm.controls).forEach(ctrl => ctrl.updateValueAndValidity());

    if (this.tableKey === 'BIDDING_LIST') {
      this.showResponseDialog = true;
      this.loadBiddingDetails();
    } else {
      this.onInterestedChange(true);
      this.showResponseDialog = true;
    }
    this.cdr.detectChanges();
  }

  onCloseResponseDialog() {
    this.showResponseDialog = false;
    this.resetBiddingState();
    this.resetItemsTable();
  }

  // ─── BIDDING_LIST: load detail and populate state ────────────────────────────
  loadBiddingDetails() {
    const bidId = this.responseRow?.bidId;
    if (!bidId) return;

    (this.process_Service['getVehicleBiddingRfqDetails'] as CallableFunction)(bidId).subscribe({
      next: (res: any) => {
        const data = res?.data || {};
        this.bidDetailData = data;
        this.bidType = data.type;
        this.detailedResponse = data; // used by showlastResponseDateError()

        // Pre-fill interested from supplier's previous response
        const prevInterested = data.supplier?.interested;
        if (prevInterested !== null && prevInterested !== undefined) {
          this.responseForm.patchValue({
            interested: prevInterested,
            remark: data.supplier?.remark || '',
            remarks: data.supplier?.response?.remarks || ''
          });
        }

        if (data.type === 'VEHICLE') {
          this.vehiclePrice = data.supplier?.price ?? null;
          this.vehicleRemarks = data.supplier?.remark ?? data.supplier?.response?.remarks ?? '';
        } else {
          // HANDLER or EQUIPMENT — map details array (roleName is at same level as location)
          this.detailResponseItems = (data.details || []).map((d: any) => ({
            ...d,
            price: d.response?.price ?? null,
            remarks: d.response?.remarks ?? '',
          }));
        }

        this.showBiddingTable = true;
        this.cdr.detectChanges();
      },
      error: (err: any) => {
        this.utilityService.openSnackBar(err?.error?.message || 'Failed to load bid details');
        this.showBiddingTable = false;
      }
    });
  }

  // ─── BIDDING_LIST: submit ─────────────────────────────────────────────────────
  onSubmitBid() {
    const bidSupplierId = this.bidDetailData?.supplier?.bidSupplierId;
    if (!bidSupplierId) {
      this.utilityService.openSnackBar('Bid supplier ID not found!');
      return;
    }

    const formValue = this.responseForm.getRawValue();
    const interested = formValue.interested;

    let payload: any = {
      interested,
      remark: formValue.remark || '',
    };

    if (interested) {
      if (this.bidType === 'VEHICLE') {
        payload.price = this.vehiclePrice;
        payload.remarks = this.vehicleRemarks;
      } else {
        // HANDLER or EQUIPMENT
        payload.detailResponses = this.detailResponseItems
          .filter(d => d.price !== null || d.remarks?.trim())
          .map(d => ({
            detailId: d.detailId,
            price: d.price,
            remarks: d.remarks,
          }));
      }
    }

    (this.process_Service['vendorVehicleBiddingShowInterest'] as CallableFunction)(
      bidSupplierId,
      payload
    ).subscribe({
      next: (res: any) => {
        this.utilityService.openSnackBar(res?.message || 'Response submitted successfully');
        this.showResponseDialog = false;
        this.resetBiddingState();
        this.getData(this.lastPayload);
      },
      error: (err: any) => {
        this.utilityService.openSnackBar(err?.error?.message || 'Failed to submit response');
      }
    });
  }

  // ─── VENDOR_PORTAL: submit all RFQ items ─────────────────────────────────────
  onSubmitResponse() {
    if (this.responseForm.invalid) return;
    if (this.tableKey === 'BIDDING_LIST') return;

    const formValue = this.responseForm.getRawValue();
    const rfqId = this.responseRow?.rfqId;
    if (!rfqId) {
      this.utilityService.openSnackBar('RFQ ID not found!');
      return;
    }

    const responseParty = this.itemsTableData.map(item => {
      const { uomId, ...rest } = item;
      return rest;
    });

    const payload = {
      ...this.responseRow,
      ...formValue,
      vendorId: this.responseRow?.vendorId,
      responseParty
    };

    (this.process_Service['vendorShowInterest'] as CallableFunction)(rfqId, payload).subscribe({
      next: (res: any) => {
        this.utilityService.openSnackBar(res?.message);
        this.showResponseDialog = false;
        this.getData(this.lastPayload);
        this.router.navigate(['procurement/vendor-portal']);
      },
      error: (err: any) => {
        this.utilityService.openSnackBar(err?.error?.message);
      }
    });
  }

  // ─── BIDDING_LIST: checkbox onChange ─────────────────────────────────────────
  // Called from p-checkbox (onChange) in BIDDING_LIST; value = checked boolean
  onInterestedChange(value: boolean) {
    if (this.tableKey === 'BIDDING_LIST') {
      // Patch the form explicitly since p-checkbox binary may not always trigger formControl
      this.responseForm.patchValue({ interested: value });
      if (!value) {
        this.vehiclePrice = null;
        this.vehicleRemarks = '';
        this.detailResponseItems = this.detailResponseItems.map(d => ({ ...d, price: null, remarks: '' }));
      }
      this.cdr.detectChanges();
      return;
    }

    // VENDOR_PORTAL
    if (value === true) {
      if (this.responseRow?.rfqId) {
        const rfqId = this.responseRow.rfqId;
        const vendorId = this.responseRow.vendorId;

        (this.process_Service['getVendorPortalRfqDetails'] as CallableFunction)(rfqId, vendorId).subscribe({
          next: (res: any) => {
            this.detailedResponse = res?.data || {};
            if (res?.data?.items) {
              this.itemsTableData = res.data.items.map((item: any) => ({ ...item }));
              this.showItemsTable = true;
            }
          },
          error: (err: any) => {
            this.utilityService.openSnackBar(err?.error?.message);
            this.showItemsTable = false;
          }
        });

        this.uomService.getUomOptions().subscribe(res => {
          this.uomOptions = Array.isArray(res?.data) ? res.data : (res?.data?.data || []);
        });
      }
    } else {
      this.resetItemsTable();
    }
  }

  showlastResponseDateError(): boolean {
    const lastResponseDate = this.detailedResponse?.lastResponseDate;
    if (!lastResponseDate) return false;
    return new Date() > new Date(lastResponseDate);
  }

  getScoreRanking(row: any): void {
    const payload = {
      rfqId: this.responseRow?.rfqId,
      itemId: row.itemId,
      price: row.price
    };
    this.process_Service.getScoreRanking(payload).subscribe({
      next: (res: any) => { row.scoreRanking = res?.data?.rank || 0; },
      error: (err: any) => { this.utilityService.openSnackBar(err?.error?.message); }
    });
  }

  onSetAllUom(uom: any) {
    if (uom) {
      this.itemsTableData.forEach(item => item.uom = uom);
    }
  }

  getBidTypeLabel(): string {
    const labels: Record<string, string> = {
      VEHICLE: 'Vehicle Bid',
      HANDLER: 'Handler Bid',
      EQUIPMENT: 'Equipment Bid',
    };
    return labels[this.bidType] || 'Bid';
  }
}