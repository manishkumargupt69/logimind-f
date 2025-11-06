
import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ConfirmationService } from 'primeng/api';
import { PurchasingprocessService } from '../purchasingprocess.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DialogModule } from 'primeng/dialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { Subject } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';

import { RadioButtonModule } from 'primeng/radiobutton';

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
  staticItems = [
    {
      itemId: 'item1',
      itemCode: 'ENG001',
      itemDescription: 'Expected fast delivery',
      quantity: 80,
      vendors: [
        { vendorName: 'Shankar Logistics', price: 1200, uom: 'CUBIC METER', remarks: 'Fast', vendorId: 'v1' },
        { vendorName: 'Global Movers', price: 1250, uom: 'CUBIC METER', remarks: 'Reliable', vendorId: 'v2' }
      ]
    },
    {
      itemId: 'item2',
      itemCode: 'BPK0091',
      itemDescription: 'Bulk packaging',
      quantity: 100,
      vendors: []
    }
  ];
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private process_Service = inject(PurchasingprocessService);
  private formEvents = inject(MasterFormEventsService);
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
  exportFn = (payload: any) => this.process_Service.getRfq(payload);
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
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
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
            item: { select: { nameCode: true } }
          }
        }
      }
    };
    this.process_Service.getRfq(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/procurement/purchasingprocess/rfq/rfq-form'], {
      info: {
        master: 'rfq',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    console.log(selected, 'row');
    this.router.navigate(['/procurement/purchasingprocess/rfq/rfq-form'], {
      info: {
        master: 'rfq',
        initialValue: selected,
        returnUrl: this.router.url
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
    onAddPo() {
      if (!this.selectedRows ) {
        this.utilityService.openSnackBar('Please select exactly one row to create PO.');
        return;
      }
      console.log('onAddPo called. selectedRows:', this.selectedRows);
      const rfqId = this.selectedRows[0]?.id;
      this.selectedRfq = this.rowData.find(rfq => rfq.id === rfqId) || null;
      console.log('selectedRfq:', this.selectedRfq);
      if (this.selectedRfq) {
       
        this.showPoDialog = true;
        if (!Array.isArray(this.selectedRfq?.rfqItem) || this.selectedRfq?.rfqItem.length === 0) {
          alert('No items found for this RFQ. Cannot create PO.');
        }
        if (!Array.isArray(this.selectedRfq?.rfqSupplier) || this.selectedRfq?.rfqSupplier.length === 0) {
          alert('No suppliers found for this RFQ. Vendor table will be empty.');
        }
      }
      this.selectedVendors = {};
      if (!this.selectedRfq || !Array.isArray(this.selectedRfq?.rfqItem) || this.selectedRfq?.rfqItem.length === 0) {
        this.utilityService.openSnackBar('No items found for this RFQ. Cannot create PO.');
        this.showPoDialog = false;
        return;
      }
    this.showPoDialog = true;
console.log('showPoDialog set to:', this.showPoDialog);
    }

    isSelectionValid() {
  return this.selectedRfq && this.selectedRfq?.rfqItem && this.selectedRfq?.rfqItem?.every((item: any) => !!this.selectedVendors[item?.itemId]);
    }

    savePoSelection() {
      if (!this.selectedRfq || !this.selectedRfq.rfqItem) return;
      const payload = this.selectedRfq.rfqItem.map((item: any) => ({
        itemId: item.itemId,
        vendorId: this.selectedVendors[item.itemId]?.vendorId,
        price: this.selectedVendors[item.itemId]?.price,
        uom: this.selectedVendors[item.itemId]?.uom,
        remarks: this.selectedVendors[item.itemId]?.remarks
      }));
      // Simulate API call
      console.log('PO Selection Payload:', payload);
      this.showPoDialog = false;
      this.utilityService.openSnackBar('PO selection saved (dummy).');
    }
  onSelectionChange(selectedRow: any) {
    this.selectedRows = selectedRow ? [selectedRow] : [];
    this.enableAddPo = this.selectedRows?.length === 1;
  }
}
