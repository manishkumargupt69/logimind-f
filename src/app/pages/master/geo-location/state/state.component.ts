import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from 'src/app/shared/master-list.component';
import { GeoServiceService } from 'src/app/pages/master/geo-location/geo-service.service'
import { ConfirmDialogModule } from 'primeng/confirmdialog';
// import { themeQuartz } from 'ag-grid-community';
// import type { RowSelectionOptions } from 'ag-grid-community';

@Component({
  selector: 'app-state',
  standalone: true,
  imports: [MasterListComponent, ConfirmDialogModule],
  providers: [ConfirmationService,],
  templateUrl: 'state.component.html',
  styleUrls: ['state.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class StateListComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private geoService = inject(GeoServiceService);

  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  columnDefs = [
    { field: 'name', headerName: 'Name', filter: true, sortable: true },
    { field: 'code', headerName: 'State Code', filter: true, sortable: true },
    { field: 'regionName', headerName: 'Region Name', filter: true, sortable: true },
    { headerName: 'Country Name', valueGetter: (params: any) => params.data?.country?.name, filter: true, sortable: true },
    { headerName: 'Country Code', valueGetter: (params: any) => params.data?.country?.code, filter: true, sortable: true },
    { field: 'clientId', headerName: 'Client Id' },
    { field: 'createdBy', headerName: 'Creator' },
    { field: 'createdAt', headerName: 'Created On' },
    { field: 'updateBy', headerName: 'Modifier' },
    { field: 'updateAt', headerName: 'Modified On' },
    { field: 'createdByRole', headerName: 'Role' }
  ];

  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
     suppressSorting: false,
     suppressFilterSync: true,      
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true,
    },
  };

  ngOnInit() {
    this.getData(this.lastPayload);
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any) {
    // Build API params including sort if present
    const apiPayload: any = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
       ...(payload.filters ? { filters: payload.filters } : {}) ,
    };

    this.geoService.getStates(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData() {
    this.router.navigate(['/state-form']);
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
    } else {
      this.router.navigate(['/state-form'], { queryParams: { id: row.id } });
    }
  }

  confirmDelete(id: any) {
    if (!id) {
      this.utilityService.openSnackBar('Please select a row to delete.');
      return;
    }
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this state?',
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.geoService.deleteState(id).subscribe({
          next: () => this.getData(this.lastPayload),
          error: err => console.error('Delete API error:', err),
        });
      },
    });
  }
}