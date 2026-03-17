import { Component, ViewEncapsulation, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { Subject } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { RadioButtonModule } from 'primeng/radiobutton';
import { ProcurementService } from '../procurement.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { primeNgModules } from "@/importPrimeNg";

@Component({
  selector: 'app-rfq',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule, RadioButtonModule, TableModule, FormsModule, DialogModule, CommonModule, primeNgModules],
  templateUrl: './rfq.component.html',
  styleUrl: './rfq.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class RfqComponent implements OnInit, OnDestroy {

  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private process_Service = inject(ProcurementService);
  private formEvents = inject(MasterFormEventsService);
  private roleManagementService = inject(RoleManagementService);
  private destroy$ = new Subject<void>();
  private commonFunctionService = inject(CommonFunctionService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  columnDefs = [];
  selectedRows: any[] = [];
  enableAddPo = false;
  showAddPo = true;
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
  selectedRfq: any = null;
  showPoDialog = false;
  selectedVendors: { [itemId: string]: any } = {};
  selectedItems: { [itemId: string]: boolean } = {}; 

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.process_Service.getRfq(finalPayload);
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
  }

  getData(payload: any) {
    this.process_Service.getRfq(this.buildPayload()).subscribe(response => {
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
      include: {
        status: { select: { codeValue: true } },
        department: { select: { nameCode: true } },
        itemGroup: { select: { nameCode: true } },
        deliveryLocation: { select: { nameCode: true } },
        bidHeader: {
          "include": {
            "bidSuppliers": {
              "include": {
                "bidSupplierResponses": true,
                "vendor": { include: { vendorRating: true } }
              }
            } 
          } 
        },
        prRfqLinks: { include: { pr: { select: { prNumber: true } } } },
        rfqItem: {
          include: {
            itemSubGroup: { select: { nameCode: true } },
            item: {
              include: {
                hsnSacCode: { select: { hsnSacCode: true, gstRate: true } },
                goodsService: { select: { codeValue: true } }
              }
            }
          }
        }
      },
      ...extra
    };
  }

  viewData(row: any) {
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/procurement/rfq/rfq-form'], {
      info: { master: 'rfq', initialValue: selected, returnUrl: this.router.url, viewOnly: true }
    });
  }

  async addData() {
    this.router.navigate(['/procurement/rfq/rfq-form'], {
      info: { master: 'rfq', initialValue: {}, returnUrl: this.router.url, options: { showSubmitButton: true } }
    });
  }

  async editData(row: any) {
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonFunctionService.canEditByClientId(selected?.clientId)) {
      this.utilityService.openSnackBar('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/procurement/rfq/rfq-form'], {
      info: { master: 'rfq', initialValue: selected, returnUrl: this.router.url, options: { showSubmitButton: true } }
    });
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];
    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} rfq(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.process_Service.deleteRfq(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('RFQ(s) deleted successfully.');
          },
          error: () => this.utilityService.openSnackBar('Error deleting rfq(s).')
        });
      },
    });
  }

  onAddPo() {
    if (!this.selectedRows || this.selectedRows.length !== 1) {
      this.utilityService.openSnackBar('Please select exactly one row to create PO.');
      return;
    }
    const rfqId = this.selectedRows[0]?.id;
    this.selectedRfq = this.rowData.find(rfq => rfq.id === rfqId) || null;
    
    if (!this.selectedRfq || !this.selectedRfq.rfqItem?.length) {
      this.utilityService.openSnackBar('No items found for this RFQ.');
      return;
    }

    if (!this.selectedRfq.bidHeader?.[0]?.bidSuppliers?.length) {
      this.utilityService.openSnackBar('No suppliers found for this RFQ.');
      return;
    }

    this.selectedVendors = {};
    this.selectedItems = {};
    this.selectedRfq.rfqItem.forEach((item: any) => {
      this.selectedItems[item.itemId] = false;
    });
    this.showPoDialog = true;
  }

  onItemCheckboxChange(item: any) {
    const checked = this.selectedItems[item.itemId];
    const checkedItems = this.selectedRfq.rfqItem.filter((itm: any) => this.selectedItems[itm.itemId]);
    
    if (!checked) {
      delete this.selectedVendors[item.itemId];
    }

    if (checkedItems.length === 0) {
      this.selectedVendors = {};
      return;
    }

    let selectedVendor = null;
    for (const itm of checkedItems) {
      if (this.selectedVendors[itm.itemId]) {
        selectedVendor = this.selectedVendors[itm.itemId];
        break;
      }
    }

    if (selectedVendor) {
      checkedItems.forEach((itm: any) => {
        this.selectedVendors[itm.itemId] = selectedVendor;
      });
    }
  }

  onVendorSelectForFirstItem(supplier: any, item: any) {
    this.selectedVendors[item.itemId] = supplier;
    this.selectedRfq.rfqItem.forEach((itm: any) => {
      if (this.selectedItems[itm.itemId]) {
        this.selectedVendors[itm.itemId] = supplier;
      }
    });
  }

  isSelectionValid() {
    if (!this.selectedRfq?.rfqItem) return false;
    const checkedItems = this.selectedRfq.rfqItem.filter((item: any) => this.selectedItems[item.itemId]);
    if (checkedItems.length === 0) return false;
    return !!this.selectedVendors[checkedItems[0].itemId];
  }

  savePoSelection() {
    const checkedItems = this.selectedRfq.rfqItem.filter((item: any) => this.selectedItems[item.itemId]);
    const firstItem = checkedItems[0];
    const selectedSupplier = this.selectedVendors[firstItem.itemId];

    const selectBranchId = localStorage.getItem('selectBranchId');
    const deliveryLocationId = this.selectedRfq?.deliveryLocationId || '';

    let poAmount = 0;
    const PODetails = checkedItems.map((item: any, idx: number) => {
      const supplier = this.selectedVendors[item.itemId];
      // Updated: mapping from bidSupplierResponses
      let response = supplier.bidSupplierResponses?.find((r: any) => r.itemId === item.itemId);
      
      let unitRate = response?.price && item.quantity ? Number((response.price / item.quantity).toFixed(2)) : 0;
      let amountWithoutTax = response?.price || 0;
      let taxRate = item?.item?.hsnSacCode?.gstRate || 0;
      let igst = 0, cgst = 0, sgst = 0;

      if (selectBranchId && deliveryLocationId && selectBranchId === deliveryLocationId) {
        cgst = (amountWithoutTax * taxRate) / 200;
        sgst = (amountWithoutTax * taxRate) / 200;
      } else {
        igst = (amountWithoutTax * taxRate) / 100;
      }

      let totalAmount = amountWithoutTax + igst + cgst + sgst;
      poAmount += totalAmount;

      return {
        srNumber: idx + 1,
        vendorId: supplier.vendorId,
        vendorCode: supplier.vendorCode || '',
        vendoraddress: supplier.vendorAddress || '',
        itemId: item.itemId,
        itemCode: item.itemCode,
        itemName: item?.item?.nameCode || '',
        hsnCode: item?.item?.hsnSacCode?.hsnSacCode || '',
        itemSubGroupId: item?.itemSubGroupId || '',
        orderedQuantity: item.quantity,
        Uom: item.uom,
        unitRate: unitRate,
        amountWithoutTax: amountWithoutTax,
        taxRate: taxRate,
        igst: igst,
        cgst: cgst,
        sgst: sgst,
        totalAmount: totalAmount,
      };
    });

    const payload = {
      poDate: new Date().toISOString(),
      branchId: this.selectedRfq?.deliveryLocationId || '',
      rfqId: this.selectedRfq?.id,
      itemGroupId: this.selectedRfq?.itemGroupId || '',
      poAmount: poAmount,
      itemNatureId: checkedItems[0]?.item?.goodsServiceId || this.selectedRfq?.goodsServiceId || '',
      paymentTermId: selectedSupplier?.vendor?.paymentTermId || '',
      remarks: '',
      PODetails
    };

    this.showPoDialog = false;
    this.process_Service.saveVendorResponse(payload).subscribe((response: any) => {
      if (response) {
        this.utilityService.openSnackBar('Purchase Order created successfully.');
      }
    });
  }

  onSelectionChange(selectedRow: any) {
    this.selectedRows = selectedRow ? [selectedRow] : [];
    this.enableAddPo = this.selectedRows?.length === 1;
  }

  // --- Helpers for updated bidSupplierResponses ---
  getSupplierResponseForItem(supplier: any, item: any) {
    if (!supplier?.bidSupplierResponses || !item?.itemId) return null;
    return supplier.bidSupplierResponses.find((r: any) => r.itemId === item.itemId) || null;
  }

  getSupplierScoreRanking(supplier: any, item: any) {
    const resp = this.getSupplierResponseForItem(supplier, item);
    return resp ? (resp.ranking || resp.scoreRanking || '-') : '-';
  }

  getSupplierRating(supplier: any) {
    return supplier?.vendor?.vendorRating?.codeValue || '-';
  }

  getSupplierPrice(supplier: any, item: any) {
    const resp = this.getSupplierResponseForItem(supplier, item);
    return resp && resp.price != null ? resp.price : '-';
  }

  isFirstCheckedItem(item: any): boolean {
    const checkedItems = this.selectedRfq.rfqItem.filter((itm: any) => this.selectedItems[itm.itemId]);
    return checkedItems.length > 0 && checkedItems[0].itemId === item.itemId;
  }

  shouldDisableVendorRadio(item: any, supplier: any): boolean {
    if (!this.selectedItems[item.itemId]) return true;
    return !this.isFirstCheckedItem(item) || !this.getSupplierResponseForItem(supplier, item);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}