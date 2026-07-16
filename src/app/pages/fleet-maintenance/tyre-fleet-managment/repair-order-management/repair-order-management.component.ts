import { Component, inject, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MasterListComponent } from '@/shared/master-list.component';
import { CommonModule } from '@angular/common';
import { ApiClientService } from '@/core/api/api-client.service';
import { REPAIR_ORDER_MANAGMENT_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-repair-order-management',
  standalone: true,
  imports: [CommonModule, MasterListComponent],
  templateUrl: './repair-order-management.component.html',
  styleUrl: './repair-order-management.component.scss'
})
export class RepairOrderManagementComponent implements OnInit {
  private router = inject(Router);
  private apiClient = inject(ApiClientService);

  ngOnInit() {
    this.onTablePayload(this.lastPayload);
  }

  rowData: any[] = [];
  totalItems: number = 0;
  
  // Based on requirement, currently implement add feature only
  showAdd = true;
  showEdit = true;
  showDelete = false;
  showView = true;
  
  lastPayload: any = { page: 1, limit: 10 };

  columnDefs: any[] = [
    { field: 'roNumber', headerName: 'RO Number', checkboxSelection: true, headerCheckboxSelection: true },
    { field: 'roDate', headerName: 'RO Date', type: 'date' },
    { field: 'location.nameCode', headerName: 'Location' },
    { field: 'store.storeName', headerName: 'Store' },
    { field: 'vendor.nameCode', headerName: 'Vendor Code' },
    { field: 'vendorName', headerName: 'Vendor Name' },
    { field: 'purpose.codeValue', headerName: 'Purpose' },
    { field: 'status.codeValue', headerName: 'Status' }
  ];

  defaultColDef = {
    resizable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
  };

  gridOptions = {
    rowSelection: {
      mode: 'singleRow'
    },
  };

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    const requestPayload = {
      ...this.lastPayload,
      include: {
          location: { select: { nameCode: true } },
          store: { select: { storeName: true } },
          vendor: { select: { nameCode: true } },
          purpose: { select: { codeValue: true } },
          status: { select: { codeValue: true } }
      }
    };

    this.apiClient.post<any>(REPAIR_ORDER_MANAGMENT_ENDPOINTS.GET_ALL, requestPayload).subscribe({
      next: (res) => {
        if (res?.status === 'success' && res?.data) {
          this.rowData = res.data.data || [];
          this.totalItems = res.data.totalRecords || 0;
        }
      }
    });
  }

  addData() {
    this.router.navigate(['/fleet-maintenance/tyre-fleet-managment/repair-order-management/form'], {
      info: {
        returnUrl: this.router.url
      }
    });
  }

  editData(item: any) {
    if (!item) return;
    const selected = Array.isArray(item) ? item[0] : item;
    if (!selected || !selected.id) return;

    this.router.navigate(['/fleet-maintenance/tyre-fleet-managment/repair-order-management/form'], {
      info: {
        returnUrl: this.router.url,
        initialValue: selected
      }
    });
  }

  viewData(item: any) {
    if (!item) return;
    const selected = Array.isArray(item) ? item[0] : item;
    if (!selected || !selected.id) return;

    this.router.navigate(['/fleet-maintenance/tyre-fleet-managment/repair-order-management/form'], {
      info: {
        returnUrl: this.router.url,
        initialValue: selected,
        viewOnly: true
      }
    });
  }
}
