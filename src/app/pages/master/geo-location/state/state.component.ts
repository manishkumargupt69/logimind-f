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
import { CommonModule } from '@angular/common';
// import { themeQuartz } from 'ag-grid-community';
// import type { RowSelectionOptions } from 'ag-grid-community';


@Component({
  selector: 'app-state',
  standalone: true,
  imports: [MasterListComponent, ConfirmDialogModule, CommonModule],
  providers: [ConfirmationService,],
  templateUrl: 'state.component.html',
  styleUrls: ['state.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class StateListComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private geoService = inject(GeoServiceService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService)

  rowData: any[] = [];
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  totalItems: number = 0;
  regions: any[] = []
  countries: any[] = []
  columnDefs: any[] = [];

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
      headerCheckbox: true,
    },
  };

  // fields = [
  //   { name: 'name', label: 'Name', type: 'text', colClass: 'w-full md:w-1/2 px-2 mb-4' },
  //   { name: 'code', label: 'Code', type: 'text', colClass: 'w-full md:w-1/2 px-2 mb-4' },
  //   { name: 'address1', label: 'Address', type: 'text', colClass: 'w-full md:w-1/2 px-2 mb-4' },
  //   { name: 'email', label: 'Email', type: 'email', colClass: 'w-full md:w-1/2 px-2 mb-4' }
  // ];

  ngOnInit() {
    this.getData(this.lastPayload);
    this.formEvents.formSubmit$.subscribe(event => {
      if (event.master === 'state') {
        console.log(event, 'event')
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'state') {
        this.handleFormCancel();
      }
    });

  }


  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any) {
    // Build API params including sort if present
    const apiPayload: any = {
      page: payload.page,
      limit: payload.limit,
      ...(payload.search ? { search: { name: payload.search } } : {}),
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
      include: {
        country: {
          select: {
            name: true,
          }
        }
      }
    };

    this.geoService.getStates(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      console.log('🧩 Final columnDefs set to:', this.columnDefs);

      this.totalItems = response?.data?.totalRecords || 0;
      // Set columnDefs from TableSetting and add valueGetter if needed
      const tableSetting = Array.isArray(response?.data?.TableSetting?.settings)
        ? response.data.TableSetting.settings
        : [];
      this.columnDefs = tableSetting.map((col: any) => {
        if (col.directValue === false) {
          return {
            ...col,
            valueGetter: (params: any) => params.data?.[col.field]?.name
          };
        }
        return col;
      });
    });
    // Fetch options from API
    this.masterService.getOptions('region/search-region').subscribe(response => {
      this.regions = response?.data?.data || [];
    });

    this.masterService.getOptions('country/search-country').subscribe(response => {
      this.countries = response?.data?.data || [];
    });
  }

  async addData() {
    this.router.navigate(['/master-form'], {
      info: {
        master: 'state',
        initialValue: {},
        options: { regions: this.regions, countries: this.countries },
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
        master: 'state',
        initialValue: selected,
        options: { regions: this.regions, countries: this.countries },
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
      message: `Are you sure you want to delete ${ids.length} state(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        const idArray = ids.map((row: any) => row.id);
        this.geoService.deleteState(idArray).subscribe({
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
    // Find the region name from the regions array
    const regionObj = this.regions.find(r => r.id === value.regionId);
    const regionName = regionObj ? regionObj.name : '';

    // Add regionName to the payload
    const payload = {
      ...value,
      regionName
    };

    if (id) {
      // Update
      this.geoService.updateState(id, payload).subscribe({
        next: () => {
          this.router.navigate(['/master/geo-location/state']);
        }
      });
    } else {
      // Add
      this.geoService.addState(payload).subscribe({
        next: () => {
          this.router.navigate(['/master/geo-location/state']);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/geo-location/state']);
  }

}