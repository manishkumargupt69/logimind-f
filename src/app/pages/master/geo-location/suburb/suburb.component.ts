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
  selector: 'app-suburb',
  standalone: true,
  providers: [ConfirmationService,],
  imports: [MasterListComponent,ConfirmDialogModule],
  templateUrl: './suburb.component.html',
  styleUrl: './suburb.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class SuburbComponent {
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
          field: 'cityId',
          headerName: 'City',
          valueGetter: (params: any) => params.data?.city?.name,
          filter: true,
          sortable: true
        },
        {
          field: 'subzoneId',
          headerName: 'Subzone',
          valueGetter: (params: any) => params.data?.subZone?.name,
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
          ...(payload.filters ? { filters: payload.filters } : {}),
          include: { city: true, subZone: true }
        };
        this.geoService.getSuburb(apiPayload).subscribe(response => {
          this.rowData = response?.data?.data || [];
          this.totalItems = response?.data?.totalRecords || 0;
        });
      }
    
      addData() {
        this.router.navigate(['/suburb-form']);
      }
    
      editData(row: any) {
        if (row) {
          this.utilityService.openSnackBar('Please select a row to edit.');
        } else {
          this.router.navigate(['/suburb-form'], { queryParams: { id: row.id } });
        }
      }
    
     confirmDelete(ids: any[]) {
  console.log('Delete called with ids:', ids);
  if (!ids || !ids.length) {
    this.utilityService.openSnackBar('Please select at least one row to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${ids.length} suburb(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      const idArray = ids.map((row: any) => row.id);
      this.geoService.deleteSuburb(idArray).subscribe({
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
