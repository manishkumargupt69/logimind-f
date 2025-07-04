import { Component, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { GeoServiceService } from '../geo-service.service';

import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { AgGridModule } from 'ag-grid-angular';
import { themeQuartz } from 'ag-grid-community';
import { ModuleRegistry } from 'ag-grid-community';
import { FormsModule } from '@angular/forms';
import { GlobalSearchComponent } from '../../../../shared/global-search.component';

ModuleRegistry.registerModules([ ]); 

@Component({
  selector: 'app-state',
  standalone: true,
  imports: [
    AgGridModule,
    ButtonModule,
    TooltipModule,
    ConfirmDialogModule,
    FormsModule,
    GlobalSearchComponent
  ],
  providers: [ConfirmationService],
  templateUrl: './state.component.html',
  styleUrls: ['./state.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class StateListComponent implements OnInit {
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private geoService = inject(GeoServiceService);
  private router = inject(Router);

  rowData: any[] = [];
  selectedRow: any = null;
  rowSelection :any = 'multiple'; // or 'single' for single selection
  searchString: string = '';

  columnDefs = [
    { field: 'name', headerName: 'Name', filter: true, sortable: true },
    { field: 'code', headerName: 'State Code', filter: true, sortable: true },
    { field: 'regionName', headerName: 'Region Name', filter: true, sortable: true },
    {
      headerName: 'Country Name',
      valueGetter: (params: any) => params.data?.country?.name,
      filter: true,
      sortable: true
    },
    {
      headerName: 'Country Code',
      valueGetter: (params: any) => params.data?.country?.code,
      filter: true,
      sortable: true
    },
    { field: 'clientId', headerName: 'Client Id' },
    { field: 'createdBy', headerName: 'Creator' },
    { field: 'createdAt', headerName: 'Created On' },
    { field: 'updateBy', headerName: 'Modifier' },
    { field: 'updateAt', headerName: 'Modified On' },
    { field: 'createdByRole', headerName: 'Role' }
  ];
  defaultColDef = {
    resizable: true,
    editable:true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
  };

  public theme = themeQuartz.withParams({ accentColor: 'blue' });

  gridOptions :any= {
    rowSelection: {
      mode: 'multiRow',      // or 'singleRow'
      checkboxes: true,      // enables row checkboxes
      headerCheckbox: true   // enables header "select all" checkbox
    }
  };

  ngOnInit() {
    this.getData();
  }

  getData(search: string = '') {
    const payload = {
      "page": 1,
      "limit": 50,
      ...(search ? { "search": { "name": search } } : {})
    };
    this.geoService.getStates(payload).subscribe({
      next: (response: any) => {
        this.rowData = response?.data?.states || [];
        console.log('Row Data:', this.rowData);
      },
      error: (err) => {
        console.error('Error fetching states:', err);
      }
    });
  }

  onRowClicked(event: any) {
    this.selectedRow = event.data;
  }

  addData() {
    this.router.navigate(['/state-form']);
  }

  editData() {
    if (this.selectedRow) {
      this.router.navigate(['/state-form'], {
        queryParams: { id: this.selectedRow.id }
      });
    } else {
      alert('Please select a row to edit.');
    }
  }

  confirmDelete(id: string): void {
    if (!id) {
      this.utilityService.openSnackBar('Please select a row to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this state?',
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => this.deleteData(id)
    });
  }

  deleteData(id: string) {
    this.geoService.deleteState(id).subscribe({
      next: () => this.getData(),
      error: (err) => console.error('Delete failed:', err)
    });
  }

  onSearch(search: string) {
    this.searchString = search;
    this.getData(this.searchString);
  }
}
