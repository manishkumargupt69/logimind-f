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
  selector: 'app-postal-code',
  standalone: true,
  imports: [MasterListComponent, ConfirmDialogModule],
  providers: [ConfirmationService,],
  templateUrl: './postal-code.component.html',
  styleUrl: './postal-code.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class PostalCodeComponent {
    private router = inject(Router);
    private confirmationService = inject(ConfirmationService);
    private utilityService = inject(UtilityService);
    private geoService = inject(GeoServiceService);
  
    rowData: any[] = [];
    totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
  
    columnDefs = [
      { field: 'code', headerName: 'Code', filter: true, sortable: true },
      {
        field: 'suburbId',
        headerName: 'Suburb',
        valueGetter: (params: any) => params.data?.suburb?.name,
        filter: true,
        sortable: true
      }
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
        ...(payload.search ? { search: { name: payload.search } } : {}),
           ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
       ...(payload.filters ? { filters: payload.filters } : {}) ,
        include: { suburb: true }
      };
      this.geoService.getPostalCode(apiPayload).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
    }
  
    addData() {
      this.router.navigate(['/postalCode-form']);
    }
  
    editData(row: any) {
      if (row) {
        this.utilityService.openSnackBar('Please select a row to edit.');
      } else {
        this.router.navigate(['/postalCode-form'], { queryParams: { id: row.id } });
      }
    }
  
   confirmDelete(ids: any[]) {
  console.log('Delete called with ids:', ids);
  if (!ids || !ids.length) {
    this.utilityService.openSnackBar('Please select at least one row to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${ids.length} postal code(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      const idArray = ids.map((row: any) => row.id);
      this.geoService.deletePostalCode(idArray).subscribe({
        next: (response) => {
          this.getData(this.lastPayload);
        },
        error: (err) => {
          console.error('Delete API error:', err);
        }
      });
    }
  });
}

}
