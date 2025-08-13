import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from 'src/app/shared/master-list.component';
import { GeoServiceService } from 'src/app/pages/master/geo-location/geo-service.service'
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
// import { themeQuartz } from 'ag-grid-community';
// import type { RowSelectionOptions } from 'ag-grid-community';
@Component({
  selector: 'app-country',
  standalone: true,
  providers: [ConfirmationService,],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './country.component.html',
  styleUrl: './country.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class CountryComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private geoService = inject(GeoServiceService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  columnDefs = [
    { field: 'name', headerName: 'Name', filter: true, sortable: true },
    { field: 'code', headerName: 'Code', filter: true, sortable: true },
    { field: 'currency', headerName: 'Currency', filter: true, sortable: true },
    { field: 'callingCode', headerName: 'Calling Code', filter: true, sortable: true },
    { field: 'continent', headerName: 'Continent', filter: true, sortable: true },
    { field: 'timezone', headerName: 'Timezone', filter: true, sortable: true },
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

  fields = [
    { field: 'name', headerName: 'Name', filter: true, sortable: true },
    { field: 'code', headerName: 'Code', filter: true, sortable: true },
    { field: 'currency', headerName: 'Currency', filter: true, sortable: true },
    { field: 'callingCode', headerName: 'Currency Code', filter: true, sortable: true },
    { field: 'continent', headerName: 'Currency Symbol', filter: true, sortable: true },
    { field: 'timezone', headerName: 'Currency Name', filter: true, sortable: true }
  ]
  exportFn = (payload: any) => this.geoService.getCountry(payload); 

  ngOnInit() {
    this.getData(this.lastPayload);
    
    // Subscribe to form submit events - allow retries after failures
    this.formEvents.formSubmit$.subscribe(event => {
      if (event.master === 'country') {
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    
    // Subscribe to form cancel events
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'country') {
        this.handleFormCancel();
      }
    });
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any) {
    const apiPayload = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {})
    };
    this.geoService.getCountry(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/geo-location/country/country-form'], {
      info: {
        master: 'country',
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
    this.router.navigate(['/master/geo-location/country/country-form'], {
      info: {
        master: 'country',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

confirmDelete(ids: string[] | string) {
  const idArray = Array.isArray(ids) ? ids : [ids];

  if (idArray.length === 0) {
    this.utilityService.openSnackBar('Please select at least one row to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${idArray.length} country(ies)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      this.geoService.deleteCountry(idArray).subscribe({
        next: () => {
          this.getData(this.lastPayload);
          this.utilityService.openSnackBar('Country(ies) deleted successfully.');
        },
        error: (err) => {
          console.error('Delete API error:', err);
          this.utilityService.openSnackBar('Error deleting country(ies).');
        }
      });
    }
  });
}

  handleFormSubmit(value: any, id: any) {

    const payload = {
      ...value
    };

    if (id) {
      // Update
      this.geoService.updateCountry(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully.');
          this.router.navigate(['/master/geo-location/country']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
          // Don't navigate on error - allow user to retry
        }
      });
    } else {
      // Add
      this.geoService.addCountry(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully.');
          this.router.navigate(['/master/geo-location/country']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
          // Don't navigate on error - allow user to retry
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/geo-location/country']);
  }



}
