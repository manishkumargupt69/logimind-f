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
  selector: 'app-city',
  standalone: true,
  providers: [ConfirmationService,],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './city.component.html',
  styleUrl: './city.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class CityComponent {
    private router = inject(Router);
    private confirmationService = inject(ConfirmationService);
    private utilityService = inject(UtilityService);
    private geoService = inject(GeoServiceService);
  
    rowData: any[] = [];
    totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
  
    columnDefs = [
      { field: 'name', headerName: 'Name', filter: true, sortable: true },
      {
        field: 'districtId',
        headerName: 'DIstrict',
        valueGetter: (params: any) => params.data?.district?.name,
        filter: true,
        sortable: true
      },
      {
        field: 'stateId',
        headerName : 'State',
        valueGetter: (params: any) => params.data?.state?.name,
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
        include: { district: true, state: true },
           ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
       ...(payload.filters ? { filters: payload.filters } : {}) ,
      };
      this.geoService.getCity(apiPayload).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
    }
  
    addData() {
      this.router.navigate(['/city-form']);
    }
  
    editData(row: any) {
      if (row) {
        this.utilityService.openSnackBar('Please select a row to edit.');
      } else {
        this.router.navigate(['/city-form'], { queryParams: { id: row.id } });
      }
    }
 confirmDelete(ids: any[]) {
  if (!ids || !ids.length) {
    this.utilityService.openSnackBar('Please select at least one row to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${ids.length} state(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      const idArray = ids.map((row: any) => row.id);
        console.log('IDs sent to deleteCity:', idArray);

      this.geoService.deleteCity(idArray).subscribe({
        next: (response) => {
          this.getData(this.lastPayload);
        },
        error: (err) => {
          console.error('Delete API error:', err);
        }
      });
    },
  });
}

  
  }
