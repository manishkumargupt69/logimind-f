import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { GeoServiceService } from 'src/app/pages/master/geo-location/geo-service.service'
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { take } from 'rxjs';
// import { themeQuartz } from 'ag-grid-community';
// import type { RowSelectionOptions } from 'ag-grid-community';

@Component({
  selector: 'app-region-list',
  standalone: true,
  imports: [MasterListComponent, ConfirmDialogModule],
  providers: [ConfirmationService],
  templateUrl: './region.component.html',
  styleUrls: ['./region.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class RegionListComponent {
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
    { field: 'name', headerName: 'Name', filter: true, sortable: true }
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
 exportFn = (payload: any) => {
  return this.geoService.getRegion({ ...payload,});
};
  fields = [
    { field: 'name', headerName: 'Name', filter: true, sortable: true }
  ];

  ngOnInit() {
    this.getData(this.lastPayload);
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'region') {
        console.log(event, 'event')
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'region') {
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
    };
    this.geoService.getRegion(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/geo-location/region/region-form'], {
      info: {
        master: 'region',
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
    this.router.navigate(['/master/geo-location/region/region-form'], {
      info: {
        master: 'region',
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
    message: `Are you sure you want to delete ${idArray.length} region(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      this.geoService.deleteRegion(idArray).subscribe({
        next: () => {
          this.getData(this.lastPayload);
          this.utilityService.openSnackBar('Region(s) deleted successfully.');
        },
        error: (err) => {
          console.error('Delete API error:', err);
          this.utilityService.openSnackBar('Error deleting region(s).');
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
      this.geoService.updateRegion(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully.');
          this.router.navigate(['/master/geo-location/region']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    } else {
      // Add
      this.geoService.addRegion(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully.');
          this.router.navigate(['/master/geo-location/region']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/geo-location/region']);
  }

}