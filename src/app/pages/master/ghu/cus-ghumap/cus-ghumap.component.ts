import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { GhuService } from '../ghu.service';

@Component({
  selector: 'app-cus-ghumap',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './cus-ghumap.component.html',
  styleUrl: './cus-ghumap.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class CusGHUMapComponent {
    private router = inject(Router);
    private confirmationService = inject(ConfirmationService);
    private utilityService = inject(UtilityService);
    private ghuService = inject(GhuService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '' };

  columnDefs = [
    { field: 'customerGHUCode', headerName: 'Customer GHU Code', filter: true, sortable: true },
    { field: 'customerGHUDescription', headerName: 'Customer GHU Description', filter: true, sortable: true },
    { field: 'GHUCode', headerName: 'GHU Code', filter: true, sortable: true },
    { field: 'customerName', headerName: 'Customer Name', filter: true, sortable: true },
    { field: 'customerCode', headerName: 'Customer Code', filter: true, sortable: true },
    { field: 'remark', headerName: 'Remark', filter: true, sortable: true }
  ];
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150
  };

  // theme = themeQuartz.withParams({ accentColor: 'blue' });
  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  ngOnInit() {
    this.getData(this.lastPayload);
  }

  onTablePayload(payload: any) {
    this.lastPayload = payload;
    this.getData(payload);
  }

  getData(payload: any) {
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {})
    };
    this.ghuService.getCusGHUMap(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData() {
    this.router.navigate(['/cus-ghu-map-form']);
  }

  editData(row: any) {
    if (row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
    } else {
      this.router.navigate(['/cus-ghu-map-form'], { queryParams: { id: row.id } });
    }
  }
confirmDelete(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];

  if (idArray.length === 0) {
    this.utilityService.openSnackBar('Please select at least one row to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${idArray.length} cus ghu map(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      this.ghuService.deleteCusGHUMap(idArray).subscribe({
        next: () => {
          this.getData(this.lastPayload);
          this.utilityService.openSnackBar('Cus GHU Map(s) deleted successfully.');
        },
        error: (err) => {
          this.utilityService.openSnackBar('Error deleting cus ghu map(s).');
          console.error('Delete API error:', err);
        }
      });
    },
  });
}

}
