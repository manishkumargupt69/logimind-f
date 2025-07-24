import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { ClientService } from '../client.service';
import { MasterFormEventsService } from 'src/app/shared/master-form-events.service';
import { MasterFieldConfigService } from 'src/app/shared/master-field-config.service';
import { MasterService } from '../../master.service';
import { take } from 'rxjs';
// import { themeQuartz } from 'ag-grid-community';
// import type { RowSelectionOptions } from 'ag-grid-community';

@Component({
  selector: 'app-client',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './client.component.html',
  styleUrl: './client.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ClientComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private clientService = inject(ClientService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  cities: any[] = [];
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '' };

  columnDefs = [
    { field: 'clientId', headerName: 'Client Id', filter: true, sortable: true },
    { field: 'name', headerName: 'Name', filter: true, sortable: true },
    { field: 'mobile', headerName: 'Mobile', filter: true, sortable: true },
    { field: 'email', headerName: 'Email Id', filter: true, sortable: true }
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


  ngOnInit() {
    this.getData(this.lastPayload);
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'client') {
        // Only include fields that are not null or undefined in the payload
        const filteredValue = Object.entries(event.value)
          .filter(([_, v]) => v !== null && v !== undefined && v !== '')
          .reduce((acc, [k, v]) => ({ ...acc, [k]: v }), {});
        console.log({ ...event, value: filteredValue }, 'event');
        this.handleFormSubmit(filteredValue, event?.id);
      }
    })
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'client') {
        this.handleFormCancel();
      }
    });

  }

  constructor(private masterService: MasterService) { }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any) {
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {})
    };
    this.clientService.getClient(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
    this.masterService.getOptions('city/search-city').subscribe(response => {
      this.cities = response?.data?.data || [];
    });
  }

  async addData() {
    this.router.navigate(['/master-form'], {
      info: {
        master: 'client',
        initialValue: {},
        returnUrl: this.router.url,
        options: { cities: this.cities }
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
        master: 'client',
        initialValue: selected,
        returnUrl: this.router.url,
        options: { cities: this.cities }
      }
    });
  }

  confirmDelete(id: any) {
    if (!id) {
      this.utilityService.openSnackBar('Please select at least one row to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${id} client(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        // const idArray = ids.map((row: any) => row.id);
        this.clientService.deleteClient(id).subscribe({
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
      this.clientService.updateClient(id, payload).subscribe({
        next: () => {
          this.router.navigate(['/master/client/client']);
        }
      });
    } else {
      // Add
      this.clientService.addClient(payload).subscribe({
        next: () => {
          this.router.navigate(['/master/client/client']);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/client/client']);
  }


}