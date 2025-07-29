import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from 'src/app/shared/master-list.component';
import { GeoServiceService } from 'src/app/pages/master/geo-location/geo-service.service'
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from 'src/app/shared/master-form-events.service';
import { MasterFieldConfigService } from 'src/app/shared/master-field-config.service';
import { MasterService } from '../../master.service';
import { take } from 'rxjs/operators';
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
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
  districts: any[] = [];
  states: any[] = [];
  columnDefs = [
    { field: 'name', headerName: 'Name', filter: true, sortable: true },
    {
      field: 'districtId',
      headerName: 'District',
      valueGetter: (params: any) => params.data?.district?.name,
      filter: true,
      sortable: true
    },
    {
      field: 'stateId',
      headerName: 'State',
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
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true,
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
    this.formEvents.formSubmit$
      .pipe(take(1))
      .subscribe(event => {
        if (event.master === 'city') {
          console.log(event, 'event')
          this.handleFormSubmit(event.value, event?.id);
        }
      });
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'city') {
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
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      include: {
        district: {
          select: { name: true }
        }, state: {
          select: { name: true }
        }
      },
    };
    this.geoService.getCity(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });

    this.masterService.getOptions('state/search-state', {
  limit: 1000
}).subscribe(response => {
  this.states = response?.data?.data || [];
});

this.masterService.getOptions('district/search-district', {
  limit: 1000
}).subscribe(response => {
  this.districts = response?.data?.data || [];
});

  }

  addData() {
    this.router.navigate(['/master-form'], {
      info: {
        master: 'city',
        initialValue: {},
        options: { states: this.states, districts: this.districts },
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
        master: 'city',
        initialValue: selected,
        options: { states: this.states, districts: this.districts },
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
      message: `Are you sure you want to delete ${ids.length} city(s)?`,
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

  handleFormSubmit(value: any, id: any) {

    const payload = {
      ...value
    };

    if (id) {
      // Update
      this.geoService.updateCity(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully.');
          this.router.navigate(['/master/geo-location/city']);
        }
      });
    } else {
      // Add
      this.geoService.addCity(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully.');
          this.router.navigate(['/master/geo-location/city']);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/geo-location/city']);
  }

}
