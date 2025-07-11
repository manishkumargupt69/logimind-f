import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { ConfirmationService } from 'primeng/api';
import { ConfigService } from '../config.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterListComponent } from '@/shared/master-list.component';
// import { themeQuartz } from 'ag-grid-community';
// import type { RowSelectionOptions } from 'ag-grid-community';

@Component({
  selector: 'app-system-level',
  standalone:true,
  providers: [ConfirmationService],
  imports: [MasterListComponent,ConfirmDialogModule],
  templateUrl: './system-level.component.html',
  styleUrl: './system-level.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class SystemLevelComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private configService = inject(ConfigService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '' };

  columnDefs = [
    { field: 'level', headerName: 'Level', filter: true, sortable: true },
    { field: 'parameterName', headerName: 'Parameter Name', filter: true, sortable: true },
    { field: 'parameterValue', headerName: 'Parameter Value', filter: true, sortable: true },
    { field: 'impact', headerName: 'Impact', filter: true, sortable: true },
    { field: 'remark', headerName: 'Remark', filter: true, sortable: true },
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
    this.configService.getSystemLevel(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData() {
    this.router.navigate(['/system-level-form']);
  }

  editData(row: any) {
    if (row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
    } else {
      this.router.navigate(['/system-level-form'], { queryParams: { id: row.id } });
    }
  }

  confirmDelete(id: any) {
    console.log('Delete called with id:', id);
    if (!id) {
      this.utilityService.openSnackBar('Please select a row to delete.');
      return;
    }
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this system level?',
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.configService.deleteSystemLevel(id).subscribe({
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
