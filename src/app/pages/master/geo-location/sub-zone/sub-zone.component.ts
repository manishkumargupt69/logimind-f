import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ConfirmationService } from 'primeng/api';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from 'src/app/shared/master-list.component';
import { GeoServiceService } from 'src/app/pages/master/geo-location/geo-service.service'
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { take } from 'rxjs';
// import { themeQuartz } from 'ag-grid-community';
// import type { RowSelectionOptions } from 'ag-grid-community';

@Component({
  selector: 'app-sub-zone',
  standalone: true,
  providers: [ConfirmationService,],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './sub-zone.component.html',
  styleUrl: './sub-zone.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class SubZoneComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private geoService = inject(GeoServiceService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService)
  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  columnDefs = [
    { field: 'name', headerName: 'Name', filter: true, sortable: true },
    {
      field: 'zoneId',
      headerName: 'Zone',
      valueGetter: (params: any) => params.data?.zone?.name,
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
 exportFn = (payload: any) => {
  return this.geoService.getSubZone({ ...payload,});
};
  fields = [
    { name: 'name', label: 'Name', type: 'text', colClass: 'w-full md:w-1/2 px-2 mb-4' }
  ]

  ngOnInit() {
    this.getData(this.lastPayload);
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'subzone') {
        console.log(event, 'event')
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'subzone') {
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
        zone: {
          select: { name: true }
        }
      }
    };
    this.geoService.getSubZone(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/geo-location/sub-zone/sub-zone-form'], {
      info: {
        master: 'subzone',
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
    this.router.navigate(['/master/geo-location/sub-zone/sub-zone-form'], {
      info: {
        master: 'subzone',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }


confirmDelete(item: string | any | any[]) {
  const idArray = Array.isArray(item)
    ? item.map((row: any) => row.id || row).filter((id: any) => !!id)
    : typeof item === 'string'
    ? [item]
    : item && typeof item === 'object' && item.id
    ? [item.id]
    : [];

  if (idArray.length === 0) {
    this.utilityService.openSnackBar('Please select at least one subzone to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${idArray.length} subzone(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      this.geoService.deleteSubZone(idArray).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Subzone(s) deleted successfully.');
          this.getData(this.lastPayload);
        },
        error: (err) => {
          console.error('Delete API error:', err);
          this.utilityService.openSnackBar('Error deleting subzone(s).');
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
      this.geoService.updateSubZone(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully');
          this.router.navigate(['/master/geo-location/sub-zone']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    } else {
      // Add
      this.geoService.addSubZone(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully');
          this.router.navigate(['/master/geo-location/sub-zone']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/geo-location/sub-zone']);
  }

}
