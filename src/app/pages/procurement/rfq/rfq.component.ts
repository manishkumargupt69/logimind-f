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

@Component({
  selector: 'app-rfq',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule, RadioButtonModule, TableModule, FormsModule, DialogModule, CommonModule],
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
  lastPayload: any = { page: 1, limit: 15, search: '', sortBy: '', sortOrder: '' };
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

  getResponsesForItem(itemId: string) {
    if (!this.selectedRfq || !this.selectedRfq.rfqSupplier) return [];
    const responses: any[] = [];
    for (const supplier of this.selectedRfq.rfqSupplier) {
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
    this.lastPayload = { ...this.lastPayload, ...payload };
    const apiPayload = this.buildPayload();
    this.process_Service.getRfq(apiPayload).subscribe(response => {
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
        status: {select: {codeValue: true}},
        department: { select: { nameCode: true } },
        itemGroup: { select: { nameCode: true } },
        deliveryLocation: { select: { nameCode: true } },
        rfqSupplier: {
          include: {
            rfqResponse: true,
            status: { select: { codeValue: true } },
            vendor: { select: { nameCode: true, name: true, address1: true } }
          }
        },
        rfqItem: {
          include: {
            item: { select: { itemCode: true ,hsnSacCode: true,itemGroupId: true ,itemSubGroupId: true} }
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
    // Prevent editing if already submitted
    if (selected && selected.submit === true) {
      this.utilityService.openSnackBar("You can't edit this form because it has already been submitted.");
      return;
    }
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
    vendorData:any[] = [];
    selectedItems: { [itemId: string]: boolean } = {}; // Track checked items

    onAddPo() {
      if (!this.selectedRows ) {
        this.utilityService.openSnackBar('Please select exactly one row to create PO.');
        return;
      }
      const rfqId = this.selectedRows[0]?.id;
      this.selectedRfq = this.rowData.find(rfq => rfq.id === rfqId) || null;
      // --- DEMO STATIC VENDOR & ITEM DATA ---
      if (this.selectedRfq) {
        // Static item list for demo
        // this.selectedRfq.rfqItem = [
        //   { itemId: 'ITEM1', itemCode: 'ITM-001', itemDescription: 'Item One', uom: 'PCS', quantity: 10 },
        //   { itemId: 'ITEM2', itemCode: 'ITM-002', itemDescription: 'Item Two', uom: 'BOX', quantity: 5 },
        //   { itemId: 'ITEM3', itemCode: 'ITM-003', itemDescription: 'Item Three', uom: 'KG', quantity: 20 },
        //   { itemId: 'ITEM4', itemCode: 'ITM-004', itemDescription: 'Item Four', uom: 'MTR', quantity: 15 },
        //   { itemId: 'ITEM5', itemCode: 'ITM-005', itemDescription: 'Item Five', uom: 'PCS', quantity: 25 },
        //   { itemId: 'ITEM6', itemCode: 'ITM-006', itemDescription: 'Item Six', uom: 'PCS', quantity: 30 },
        //   { itemId: 'ITEM7', itemCode: 'ITM-007', itemDescription: 'Item Seven', uom: 'KG', quantity: 20 },
        //   { itemId: 'ITEM8', itemCode: 'ITM-008', itemDescription: 'Item Eight', uom: 'KG', quantity: 20 },
        // ];
        // // Static vendors for demo
        // this.selectedRfq.rfqSupplier = [
        //   {
        //     vendorId: 'VEND1',
        //     vendorName: 'Alpha Supplies',
        //     vendorCode: 'ALP001',
        //     rfqResponse: [
        //       { itemId: 'ITEM1', price: 100, uom: 'PCS', remarks: 'Alpha best price' },
        //       { itemId: 'ITEM2', price: 210, uom: 'BOX', remarks: 'Alpha quick ship' },
        //       { itemId: 'ITEM3', price: 320, uom: 'KG', remarks: 'Alpha warranty' },
        //       { itemId: 'ITEM4', price: 320, uom: 'MTR', remarks: 'Alpha warranty' },
        //       { itemId: 'ITEM5', price: 320, uom: 'PCS', remarks: 'Alpha warranty' },
        //       { itemId: 'ITEM6', price: 320, uom: 'KG', remarks: 'Alpha warranty' },
        //       { itemId: 'ITEM7', price: 320, uom: 'KG', remarks: 'Alpha warranty' }
        //     ]
        //   },
        //   {
        //     vendorId: 'VEND2',
        //     vendorName: 'Beta Traders',
        //     vendorCode: 'BET002',
        //     rfqResponse: [
        //       { itemId: 'ITEM1', price: 105, uom: 'PCS', remarks: 'Beta discount' },
        //       { itemId: 'ITEM2', price: 215, uom: 'BOX', remarks: 'Beta fast delivery' },
        //       { itemId: 'ITEM3', price: 325, uom: 'KG', remarks: 'Beta support' },
        //       { itemId: 'ITEM4', price: 320, uom: 'MTR', remarks: 'Beta warranty' },
        //       { itemId: 'ITEM5', price: 320, uom: 'PCS', remarks: 'Beta warranty' },
        //       { itemId: 'ITEM6', price: 320, uom: 'KG', remarks: 'Beta warranty' },
        //       { itemId: 'ITEM7', price: 320, uom: 'KG', remarks: 'Beta warranty' }
        //     ]
        //   },
        //   {
        //     vendorId: 'VEND3',
        //     vendorName: 'Gamma Exports',
        //     vendorCode: 'GAM003',
        //     rfqResponse: [
        //       { itemId: 'ITEM1', price: 110, uom: 'PCS', remarks: 'Gamma reliable' },
        //       { itemId: 'ITEM2', price: 220, uom: 'BOX', remarks: 'Gamma flexible' },
        //       { itemId: 'ITEM3', price: 330, uom: 'KG', remarks: 'Gamma guarantee' },
        //       { itemId: 'ITEM4', price: 330, uom: 'MTR', remarks: 'Gamma guarantee' },
        //       { itemId: 'ITEM5', price: 330, uom: 'PCS', remarks: 'Gamma guarantee' },
        //       { itemId: 'ITEM6', price: 330, uom: 'KG', remarks: 'Gamma guarantee' },
        //       { itemId: 'ITEM7', price: 330, uom: 'KG', remarks: 'Gamma guarantee' }
        //     ]
        //   },
        //   {
        //     vendorId: 'VEND4',
        //     vendorName: 'Delta Corp',
        //     vendorCode: 'DEL004',
        //     rfqResponse: [
        //       { itemId: 'ITEM1', price: 108, uom: 'PCS', remarks: 'Delta payment terms' },
        //       { itemId: 'ITEM2', price: 218, uom: 'BOX', remarks: 'Delta express' },
        //       { itemId: 'ITEM3', price: 328, uom: 'KG', remarks: 'Delta after sales' },
        //       { itemId: 'ITEM4', price: 328, uom: 'MTR', remarks: 'Delta after sales' },
        //       { itemId: 'ITEM5', price: 328, uom: 'PCS', remarks: 'Delta after sales' },
        //       { itemId: 'ITEM6', price: 328, uom: 'KG', remarks: 'Delta after sales' },
        //       { itemId: 'ITEM7', price: 328, uom: 'KG', remarks: 'Delta after sales' }
        //     ]
        //   },
        //   {
        //     vendorId: 'VEND5',
        //     vendorName: 'Epsilon Supplies',
        //     vendorCode: 'EPS005',
        //     rfqResponse: [
        //       { itemId: 'ITEM1', price: 108, uom: 'PCS', remarks: 'Epsilon payment terms' },
        //       { itemId: 'ITEM2', price: 218, uom: 'BOX', remarks: 'Epsilon express' },
        //       { itemId: 'ITEM3', price: 328, uom: 'KG', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM4', price: 328, uom: 'MTR', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM5', price: 328, uom: 'PCS', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM6', price: 328, uom: 'KG', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM7', price: 328, uom: 'KG', remarks: 'Epsilon after sales' }
        //     ]
        //   },
        //   {
        //     vendorId: 'VEND6',
        //     vendorName: 'Zeta Industries',
        //     vendorCode: 'ZET006',
        //     rfqResponse: [
        //       { itemId: 'ITEM1', price: 108, uom: 'PCS', remarks: 'Zeta payment terms' },
        //       { itemId: 'ITEM2', price: 218, uom: 'BOX', remarks: 'Zeta express' },
        //       { itemId: 'ITEM3', price: 328, uom: 'KG', remarks: 'Zeta after sales' },
        //       { itemId: 'ITEM4', price: 328, uom: 'MTR', remarks: 'Zeta after sales' },
        //       { itemId: 'ITEM5', price: 328, uom: 'PCS', remarks: 'Zeta after sales' },
        //       { itemId: 'ITEM6', price: 328, uom: 'KG', remarks: 'Zeta after sales' },
        //       { itemId: 'ITEM7', price: 328, uom: 'KG', remarks: 'Zeta after sales' }
        //     ]
        //   },
        //   {
        //     vendorId: 'VEND7',
        //     vendorName: 'Epsilon Supplies',
        //     vendorCode: 'EPS005',
        //     rfqResponse: [
        //       { itemId: 'ITEM1', price: 108, uom: 'PCS', remarks: 'Epsilon payment terms' },
        //       { itemId: 'ITEM2', price: 218, uom: 'BOX', remarks: 'Epsilon express' },
        //       { itemId: 'ITEM3', price: 328, uom: 'KG', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM4', price: 328, uom: 'MTR', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM5', price: 328, uom: 'PCS', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM6', price: 328, uom: 'KG', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM7', price: 328, uom: 'KG', remarks: 'Epsilon after sales' }
        //     ]
        //   },
        //   {
        //     vendorId: 'VEND8',
        //     vendorName: 'Zeta Industries',
        //     vendorCode: 'ZET006',
        //     rfqResponse: [
        //       { itemId: 'ITEM1', price: 108, uom: 'PCS', remarks: 'Zeta payment terms' },
        //       { itemId: 'ITEM2', price: 218, uom: 'BOX', remarks: 'Zeta express' },
        //       { itemId: 'ITEM3', price: 328, uom: 'KG', remarks: 'Zeta after sales' },
        //       { itemId: 'ITEM4', price: 328, uom: 'MTR', remarks: 'Zeta after sales' },
        //       { itemId: 'ITEM5', price: 328, uom: 'PCS', remarks: 'Zeta after sales' },
        //       { itemId: 'ITEM6', price: 328, uom: 'KG', remarks: 'Zeta after sales' },
        //       { itemId: 'ITEM7', price: 328, uom: 'KG', remarks: 'Zeta after sales' }
        //     ]
        //   },
        //   {
        //     vendorId: 'VEND9',
        //     vendorName: 'Epsilon Supplies',
        //     vendorCode: 'EPS005',
        //     rfqResponse: [
        //       { itemId: 'ITEM1', price: 108, uom: 'PCS', remarks: 'Epsilon payment terms' },
        //       { itemId: 'ITEM2', price: 218, uom: 'BOX', remarks: 'Epsilon express' },
        //       { itemId: 'ITEM3', price: 328, uom: 'KG', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM4', price: 328, uom: 'MTR', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM5', price: 328, uom: 'PCS', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM6', price: 328, uom: 'KG', remarks: 'Epsilon after sales' },
        //       { itemId: 'ITEM7', price: 328, uom: 'KG', remarks: 'Epsilon after sales' }
        //     ]
        //   }
        // ];
        this.showPoDialog = true;

        if (!Array.isArray(this.selectedRfq?.rfqItem) || this.selectedRfq?.rfqItem.length === 0) {
          this.utilityService.openSnackBar('No items found for this RFQ. Cannot create PO.');
             this.showPoDialog = false;
        return;
        }
        if (!Array.isArray(this.selectedRfq?.rfqSupplier) || this.selectedRfq?.rfqSupplier.length === 0) {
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
      // Lock vendor for all checked items
      checkedItems.forEach((item: any) => {
        this.selectedVendors[item.itemId] = selectedSupplier;
      });
      // Build PODetails
      let poAmount = 0;
      const PODetails = checkedItems.map((item: any, idx: number) => {
        const supplier = this.selectedVendors[item.itemId];
        let response = supplier.rfqResponse?.find((r: any) => r.itemId === item.itemId);
        // fallback: if no rfqResponse, use item price if available
        let unitRate = response?.price / item.quantity || 0;; 
        let amountWithoutTax = response.price || 0;
        poAmount += amountWithoutTax;
        return {
          srNumber: idx + 1,
          itemId: item.itemId,
          itemCode: item.itemCode,
          itemName: item.itemName || '',
          hsnCode: item.item?.hsnSacCode || '',
          orderedQuantity: item.quantity,
          Uom: item.uom,
          unitRate: unitRate,
          amountWithoutTax: amountWithoutTax,
          igst: 0,
          cgst: 0,
          sgst: 0,
          totalAmount:  amountWithoutTax, // + igst/cgst/sgst if needed
        };
      });

      // Build top-level PO payload
      const payload = {
        poNumber:'6526627',
        poDate: new Date().toISOString(),
        // poStatusId:"",
        branchId: localStorage.getItem('selectBranchId'),
        vendorId: selectedSupplier.vendorId,
        vendorCode: selectedSupplier.vendorCode,
        vendoraddress: selectedSupplier.vendorAddress || selectedSupplier.vendor?.address1 || '',
        itemGroupId: checkedItems[0]?.item?.itemGroupId || '',
        itemSubGroupId: checkedItems[0]?.item?.itemSubGroupId || '',
        poAmount: poAmount,
        remarks: '', // Set as needed
        PODetails
      };
      this.showPoDialog = false;
      this.process_Service.saveVendorResponse(payload).subscribe((response:any) => {
        if(response){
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
    if (!this.selectedRfq?.rfqSupplier) return false;
    return this.selectedRfq.rfqSupplier.some(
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
