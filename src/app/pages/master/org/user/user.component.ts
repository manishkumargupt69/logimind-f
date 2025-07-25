import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { OrgService } from '../org.service';
import { MasterFormEventsService } from 'src/app/shared/master-form-events.service';
import { MasterFieldConfigService } from 'src/app/shared/master-field-config.service';
import { take } from 'rxjs';
// import { themeQuartz } from 'ag-grid-community';
// import type { RowSelectionOptions } from 'ag-grid-community';

@Component({
  selector: 'app-user',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './user.component.html',
  styleUrl: './user.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class UserComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private orgService = inject(OrgService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  columnDefs = [
    { field: 'name', headerName: 'Name', filter: true, sortable: true },
    { field: 'email', headerName: 'Email', filter: true, sortable: true },
    { field: 'mobile', headerName: 'Mobile', filter: true, sortable: true },
    { field: 'userId', headerName: 'User Id', filter: true, sortable: true }
  ];
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true
  };

  // theme = themeQuartz.withParams({ accentColor: 'blue' });
  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  fields = [
    { field: 'name', headerName: 'Name', filter: true, sortable: true },
    { field: 'email', headerName: 'Email', filter: true, sortable: true },
    { field: 'mobile', headerName: 'Mobile', filter: true, sortable: true },
    { field: 'userId', headerName: 'User Id', filter: true, sortable: true },
    { field: 'pwdHash', headerName: 'Pwd Hash', filter: true, sortable: true }
  ]

  ngOnInit() {
    this.getData(this.lastPayload);
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'user') {
        console.log(event, 'event')
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'user') {
        this.handleFormCancel();
      }
    });
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any) {
    const apiPayload: any = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {})
    };
    this.orgService.getUser(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master-form'], {
      info: {
        master: 'user',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  async editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }
    // Before navigating, resolve your options:
    const selected = Array.isArray(row) ? row[0] : row;
    console.log(selected, 'row');
    this.router.navigate(['/master-form'], {
      info: {
        master: 'user',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(ids: any[]) {
    if (!ids || !ids.length) {
      this.utilityService.openSnackBar('Please select at least one row to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${ids.length} user(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        const idArray = ids.map((row: any) => row.id);
        this.orgService.deleteUser(idArray).subscribe({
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

  handleFormSubmit(value: any, id: any) {
    const payload = {
      ...value
    };

    if (id) {
      // Update
      this.orgService.updateUser(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully.');
          this.router.navigate(['/master/org/user']);
        }
      });
    } else {
      // Add
      this.orgService.addUser(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully.');
          this.router.navigate(['/master/org/user']);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/org/user']);
  }


}
