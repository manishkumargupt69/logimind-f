import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { GhuService } from '../ghu.service';

@Component({
  selector: 'app-ghu',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './ghu.component.html',
  styleUrl: './ghu.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class GhuComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private ghuService = inject(GhuService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '' };

  columnDefs = [
    { field: 'code', headerName: 'Code', filter: true, sortable: true },
    { field: 'description', headerName: 'Description', filter: true, sortable: true }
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
    this.ghuService.getGHU(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

 async addData() {
    this.router.navigate(['/master/ghu/ghu/ghu-form'], {
      info: {
        master: 'ghu',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  editData(row: any) {
    if (row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
    } else {
      this.router.navigate(['/ghu-form'], { queryParams: { id: row.id } });
    }
  }

confirmDelete(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];

  if (idArray.length === 0) {
    this.utilityService.openSnackBar('Please select at least one row to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${idArray.length} ghu(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      this.ghuService.deleteGHU(idArray).subscribe({
        next: () => {
          this.getData(this.lastPayload);
          this.utilityService.openSnackBar('GHU(s) deleted successfully.');
        },
        error: (err) => {
          console.error('Delete API error:', err);
          this.utilityService.openSnackBar('Error deleting GHU(s).');
        }
      });
    },
  });
}
handleGhuFormSubmit(value: any, id: any) {
  const payload = {
    ...value
  };

  if (id) {
    // Update
    this.ghuService.updateGHU(id, payload).subscribe({
      next: () => {
        this.utilityService.openSnackBar('Data Updated Successfully');
        this.router.navigate(['/master/geo-location/ghu']);
      },
      error: (err) => {
        this.utilityService.openSnackBar(err.error.message);
      }
    });
  } else {
    // Add
    this.ghuService.addGHU(payload).subscribe({
      next: () => {
        this.utilityService.openSnackBar('Data Created Successfully');
        this.router.navigate(['/master/geo-location/ghu']);
      },
      error: (err) => {
        this.utilityService.openSnackBar(err.error.message);
      }
    });
  }
}


}
