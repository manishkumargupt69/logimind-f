import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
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
export class RfqComponent {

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
  rankingOptions = [];
  selectedRfq: any = null;

  getResponsesForItem(itemId: string) {
    if (!this.selectedRfq || !this.selectedRfq.bidHeader[0]?.bidSuppliers) return [];
    const responses: any[] = [];
    for (const supplier of this.selectedRfq.bidHeader[0]?.bidSuppliers) {
      // If rfqResponse exists and is an array, use it
      if (Array.isArray(supplier.rfqResponse) && supplier.rfqResponse.length) {
        for (const resp of supplier.rfqResponse) {
          if (resp.itemId === itemId) {
            responses.push({
              vendorName: supplier.vendorName,
              price: resp.price,
              uom: resp.uom,
              remarks: resp.remarks,
              vendorId: supplier.vendorId
            });
          }
        }
      }
      // Fallback: If rfqResponse is missing, but supplier has price/uom/remarks directly
      else if (supplier.price && supplier.itemId === itemId) {
        responses.push({
          vendorName: supplier.vendorName,
          price: supplier.price,
          uom: supplier.uom,
          remarks: supplier.remarks,
          vendorId: supplier.vendorId
        });
      }
    }
    return responses;
  }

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
                "bidSupplierResponses": true
              }
            } } },
        prRfqLinks: {
          include: {
            pr: { select: { prNumber: true } }
          }
        },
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
    if (!row) {
      this.process_Service.getRfq(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/procurement/rfq/rfq-form'], {
      info: {
        master: 'rfq',
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    });
  }

  async addData() {
    this.router.navigate(['/procurement/rfq/rfq-form'], {
      info: {
        master: 'rfq',
        initialValue: {},
        returnUrl: this.router.url,
        options: { showSubmitButton: true }
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    if (!this.commonFunctionService.canEditByClientId(selected?.clientId)) {
      this.utilityService.openSnackBar('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/procurement/rfq/rfq-form'], {
      info: {
        master: 'rfq',
        initialValue: selected,
        returnUrl: this.router.url,
        options: { showSubmitButton: true }
      }
    });
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one rfq to delete.');
      return;
    }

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
          error: (err) => {
            this.utilityService.openSnackBar('Error deleting rfq(s).');
          }
        });
      },
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  showPoDialog = false;
  vendorResponse: { [itemId: string]: any[] } = {};
  selectedVendors: { [itemId: string]: any } = {};
  vendorData: any[] = [];
  selectedItems: { [itemId: string]: boolean } = {}; // Track checked items

  onAddPo() {
    if (!this.selectedRows) {
      this.utilityService.openSnackBar('Please select exactly one row to create PO.');
      return;
    }
    const rfqId = this.selectedRows[0]?.id;
    this.selectedRfq = this.rowData.find(rfq => rfq.id === rfqId) || null;
    if (this.selectedRfq) {
      this.showPoDialog = true;

      if (!Array.isArray(this.selectedRfq?.rfqItem) || this.selectedRfq?.rfqItem.length === 0) {
        this.utilityService.openSnackBar('No items found for this RFQ. Cannot create PO.');
        this.showPoDialog = false;
        return;
      }
      if (!Array.isArray(this.selectedRfq?.bidHeader[0]?.bidSuppliers) || this.selectedRfq?.bidHeader[0]?.bidSuppliers?.length === 0) {
        this.utilityService.openSnackBar('No suppliers found for this RFQ. Vendor table will be empty.');
        this.showPoDialog = false;
        return;
      }
    }
    this.selectedVendors = {};
    if (!this.selectedRfq || !Array.isArray(this.selectedRfq?.rfqItem) || this.selectedRfq?.rfqItem.length === 0) {
      this.utilityService.openSnackBar('No items found for this RFQ. Cannot create PO.');
      this.showPoDialog = false;
      return;
    }
    // By default, uncheck all items
    this.selectedRfq.rfqItem.forEach((item: any) => {
      this.selectedItems[item.itemId] = false;
    });
    this.showPoDialog = true;
  }

  // Called when an item checkbox is toggled
  onItemCheckboxChange(item: any) {
    const checked = this.selectedItems[item.itemId];
    const checkedItems = this.selectedRfq.rfqItem.filter((itm: any) => this.selectedItems[itm.itemId]);
    // If unchecked, clear vendor for this item
    if (!checked) {
      delete this.selectedVendors[item.itemId];
    }
    // If unchecked and no items left, clear selectedVendors
    if (checkedItems.length === 0) {
      this.selectedVendors = {};
      return;
    }
    // Find any vendor already selected for any checked item
    let selectedVendor = null;
    for (const itm of checkedItems) {
      if (this.selectedVendors[itm.itemId]) {
        selectedVendor = this.selectedVendors[itm.itemId];
        break;
      }
    }
    // If a vendor is found, assign to all checked items
    if (selectedVendor) {
      checkedItems.forEach((itm: any) => {
        this.selectedVendors[itm.itemId] = selectedVendor;
      });
    }
  }

  // Called when a vendor is selected for the first item; auto-select for all checked items
  onVendorSelectForFirstItem(supplier: any, item: any) {
    // Set for first item
    this.selectedVendors[item.itemId] = supplier;
    // For all other checked items, set same vendor
    if (this.selectedRfq && this.selectedRfq.rfqItem) {
      this.selectedRfq.rfqItem.forEach((itm: any) => {
        if (this.selectedItems[itm.itemId]) {
          this.selectedVendors[itm.itemId] = supplier;
        }
      });
    }
  }

  isSelectionValid() {
    // At least one item is checked and vendor is selected for first item
    if (!this.selectedRfq || !this.selectedRfq.rfqItem) return false;
    const checkedItems = this.selectedRfq.rfqItem.filter((item: any) => this.selectedItems[item.itemId]);
    if (checkedItems.length === 0) return false;
    const firstItem = checkedItems[0];
    return !!this.selectedVendors[firstItem?.itemId];
  }

  savePoSelection() {
    if (!this.selectedRfq || !this.selectedRfq.rfqItem) return;
    // Only include checked items
    const checkedItems = this.selectedRfq.rfqItem.filter((item: any) => this.selectedItems[item.itemId]);
    if (checkedItems.length === 0) {
      this.utilityService.openSnackBar('Please select at least one item.');
      return;
    }
    // Use the vendor selected for the first checked item for all
    const firstItem = checkedItems[0];
    const selectedSupplier = this.selectedVendors[firstItem.itemId];
    if (!selectedSupplier) {
      this.utilityService.openSnackBar('Please select a vendor for the first item.');
      return;
    }
    const selectBranchId = localStorage.getItem('selectBranchId');
    const deliveryLocationId = this.selectedRfq?.deliveryLocationId || '';

    let poAmount = 0;
    const PODetails = checkedItems.map((item: any, idx: number) => {
      const supplier = this.selectedVendors[item.itemId];
      let response = supplier.rfqResponse?.find((r: any) => r.itemId === item.itemId);
      let unitRate = response?.price && item.quantity ? Number((response.price / item.quantity).toFixed(2)) : 0;
      let amountWithoutTax = response?.price || 0;
      let taxRate = item?.item?.hsnSacCode?.gstRate || 0;
      let igst = 0, cgst = 0, sgst = 0;
      if (selectBranchId && deliveryLocationId && selectBranchId === deliveryLocationId) {
        cgst = (amountWithoutTax * taxRate) / 200; // 50% of taxRate
        sgst = (amountWithoutTax * taxRate) / 200;
      } else {
        igst = (amountWithoutTax * taxRate) / 100;
      }
      let totalAmount = amountWithoutTax + igst + cgst + sgst;
      poAmount += totalAmount;
      return {
        srNumber: idx + 1,
        vendorId: supplier.vendorId,
        vendorCode: supplier.vendor?.name || '',
        vendoraddress: supplier.vendor?.address1 || '',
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

    // Get itemNatureId from the first checked item's goodsServiceId
    let itemNatureId = '';
    if (checkedItems.length > 0 && checkedItems[0]?.item?.goodsServiceId) {
      itemNatureId = checkedItems[0].item.goodsServiceId;
    } else if (this.selectedRfq?.goodsServiceId) {
      itemNatureId = this.selectedRfq.goodsServiceId;
    }

    // Build top-level PO payload
    const payload = {
      poDate: new Date().toISOString(),
      branchId: this.selectedRfq?.deliveryLocationId || '',
      rfqId: selectedSupplier?.RFQId,
      itemGroupId: this.selectedRfq?.itemGroupId || '',
      poAmount: poAmount,
      itemNatureId: itemNatureId,
      paymentTermId: selectedSupplier?.vendor?.paymentTermId || '',
      remarks: '',
      PODetails
    };
    this.showPoDialog = false;
    this.process_Service.saveVendorResponse(payload).subscribe((response: any) => {
      if (response) {
        this.utilityService.openSnackBar('Response saved successfully.');
      }
    });
  }
  onSelectionChange(selectedRow: any) {
    this.selectedRows = selectedRow ? [selectedRow] : [];
    this.enableAddPo = this.selectedRows?.length === 1;
  }
  // --- PO Dialog Helper Methods for Template ---
  getSupplierResponseForItem(supplier: any, item: any) {
    if (!supplier?.rfqResponse || !item?.itemId) return null;
    return supplier.rfqResponse.find((r: any) => r.itemId === item.itemId) || null;
  }

  getSupplierScoreRanking(supplier: any, item: any) {
    const resp = this.getSupplierResponseForItem(supplier, item);
    return resp && resp.scoreRanking != null ? resp.scoreRanking : '-';
  }

  getSupplierRating(supplier: any) {
    return supplier?.vendor?.vendorRating?.codeValue || '-';
  }

  getSupplierPrice(supplier: any, item: any) {
    const resp = this.getSupplierResponseForItem(supplier, item);
    return resp && resp.price != null ? resp.price : '-';
  }

  getSupplierUom(supplier: any, item: any) {
    const resp = this.getSupplierResponseForItem(supplier, item);
    return resp && resp.uom ? resp.uom : (item?.uom || '-');
  }

  getSupplierRemarks(supplier: any, item: any) {
    const resp = this.getSupplierResponseForItem(supplier, item);
    return resp && resp.remarks ? resp.remarks : '-';
  }

  hasAnySupplierResponseForItem(item: any): boolean {
    if (!this.selectedRfq?.bidHeader[0]?.bidSuppliers) return false;
    return this.selectedRfq.bidHeader[0]?.bidSuppliers?.some(
      (sup: any) => this.getSupplierResponseForItem(sup, item)
    );
  }

  hasSupplierResponseForItem(supplier: any, item: any): boolean {
    return !!this.getSupplierResponseForItem(supplier, item);
  }

  // Returns true if this item is the first checked item
  isFirstCheckedItem(item: any): boolean {
    if (!this.selectedRfq || !this.selectedRfq.rfqItem) return false;
    const checkedItems = this.selectedRfq.rfqItem.filter((itm: any) => this.selectedItems[itm.itemId]);
    return checkedItems.length > 0 && checkedItems[0].itemId === item.itemId;
  }

  // Returns true if the vendor radio should be disabled for this item/supplier
  shouldDisableVendorRadio(item: any, supplier: any): boolean {
    if (!this.selectedItems[item.itemId]) return true;
    // Only enable for the first checked item
    return !this.isFirstCheckedItem(item) || !this.hasSupplierResponseForItem(supplier, item);
  }
}
