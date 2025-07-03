import { Component, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { GeoServiceService } from '../geo-service.service';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { AgGridModule } from 'ag-grid-angular';
import { JsonPipe } from '@angular/common';



@Component({
  selector: 'app-state',
  standalone: true,
  imports: [
    AgGridModule,
    ButtonModule,
    TooltipModule,
    ConfirmDialogModule,
    JsonPipe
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
  gridApi: any;
  gridColumnApi: any;

  columnDefs = [
    { field: 'name', headerName: 'Name' },
    { field: 'code', headerName: 'State Code' },
    { field: 'regionName', headerName: 'Region Name' },
    {
      headerName: 'Country Name',
      valueGetter: (params: any) => params.data?.country?.name
    },
    {
      headerName: 'Country Code',
      valueGetter: (params: any) => params.data?.country?.code
    },
    { field: 'clientId', headerName: 'Client Id' },
    { field: 'createdBy', headerName: 'Creator' },
    { field: 'createdAt', headerName: 'Created On' },
    { field: 'updateBy', headerName: 'Modifier' },
    { field: 'updateAt', headerName: 'Modified On' },
    { field: 'createdByRole', headerName: 'Role' }
  ];

  ngOnInit() {
    this.getData();
  }

  getData() {
    this.geoService.getStates().subscribe({
      next: (response) => {
        const res = response as { data?: { data?: any[] } };
        this.rowData = res?.data?.data || [];
      },
      error: (err) => {
        console.error('Error fetching states:', err);
      }
    });
  }

  onGridReady(params: any) {
    this.gridApi = params.api;
    this.gridColumnApi = params.columnApi;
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
}
