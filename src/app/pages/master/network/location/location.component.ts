import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { NetworkService } from '../network.service';
import { MasterListComponent } from '@/shared/master-list.component';

@Component({
  selector: 'app-location',
  standalone:true,
  providers:[ConfirmationService],
  imports: [MasterListComponent,ConfirmDialogModule],
  templateUrl: './location.component.html',
  styleUrl: './location.component.scss'
})
export class LocationComponent {
    private router = inject(Router);
    private confirmationService = inject(ConfirmationService);
    private utilityService = inject(UtilityService);
    private networkService = inject(NetworkService);
  
    rowData: any[] = [];
    totalItems: number = 0;
    lastPayload: any = { page: 1, limit: 10, search: '' };
  
    columnDefs = [
      { field: 'name', headerName: 'Name', filter: true, sortable: true },
      { field: 'code', headerName: 'Code', filter: true, sortable: true }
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
  exportFn = (payload: any) => this.networkService.getLocation(payload);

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
      this.networkService.getLocation(apiPayload).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
    }
  
    addData() {
      this.router.navigate(['/article-form']);
    }
  
    editData(row: any) {
      if (row) {
        this.utilityService.openSnackBar('Please select a row to edit.');
      } else {
        this.router.navigate(['/article-form'], { queryParams: { id: row.id } });
      }
    }
  
confirmDelete(ids: string | string[]) {
  const idArray = Array.isArray(ids) ? ids : [ids];

  if (idArray.length === 0) {
    this.utilityService.openSnackBar('Please select at least one location to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${idArray.length} location(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      this.networkService.deleteLocation(idArray).subscribe({
        next: () => {
          this.getData(this.lastPayload);
          this.utilityService.openSnackBar('Location(s) deleted successfully.');
        },
        error: (err) => {
          console.error('Delete API error:', err);
          this.utilityService.openSnackBar('Error deleting location(s).');
        }
      });
    }
  });
}

    
}
