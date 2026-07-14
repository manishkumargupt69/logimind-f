import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MasterListComponent } from '@/shared/master-list.component';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-repair-order-management',
  standalone: true,
  imports: [CommonModule, MasterListComponent],
  templateUrl: './repair-order-management.component.html',
  styleUrl: './repair-order-management.component.scss'
})
export class RepairOrderManagementComponent {
  private router = inject(Router);

  rowData: any[] = [];
  totalItems: number = 0;
  
  // Based on requirement, currently implement add feature only
  showAdd = true;
  showEdit = false;
  showDelete = false;
  showView = false;
  
  lastPayload: any = { page: 1, limit: 25 };

  columnDefs: any[] = [
    { field: 'id', headerName: 'ID' },
    { field: 'location_id', headerName: 'Location ID' },
    { field: 'store_id', headerName: 'Store ID' },
    { field: 'vendor_code', headerName: 'Vendor Code' }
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
    // Fetch data using this payload once API is available
  }

  addData() {
    this.router.navigate(['/fleet-maintenance/tyre-fleet-managment/repair-order-management/form'], {
      info: {
        returnUrl: this.router.url
      }
    });
  }

  editData(row: any) {
    // Implement edit when API is available
  }

  viewData(row: any) {
    // Implement view when API is available
  }
}
