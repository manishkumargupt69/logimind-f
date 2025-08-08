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
import { CommonModule } from '@angular/common';
import { take } from 'rxjs';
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
  columnDefs: any[] = [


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
      headerCheckbox: true,
    },
  };
 exportFn = (payload: any) => {
  return this.geoService.getStates({ ...payload,});
};

  ngOnInit() {
    this.getData(this.lastPayload);
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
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
          select: { "name": true }
        }
      },
    };
    this.geoService.getStates(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/geo-location/state/state-form'], {
      info: {
        master: 'state',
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
    this.router.navigate(['/master/geo-location/state/state-form'], {
      info: {
        master: 'state',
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
    this.utilityService.openSnackBar('Please select at least one state to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${idArray.length} state(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      console.log('Deleting IDs:', idArray);
      this.geoService.deleteState(idArray).subscribe({
        next: () => {
          this.utilityService.openSnackBar('State(s) deleted successfully');
          this.getData(this.lastPayload);
        },
        error: (err) => {
          console.error('Delete API error:', err);
          this.utilityService.openSnackBar('Error deleting state(s).');
        }
      });
    },
  });
}



  handleFormSubmit(value: any, id: any) {
    // Add regionName to the payload
    const payload = {
      ...value,
      regionName: value.regionName
    };

    if (id) {
      // Update
      this.geoService.updateState(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully');
          this.router.navigate(['/master/geo-location/state']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    } else {
      // Add
      this.geoService.addState(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully');
          this.router.navigate(['/master/geo-location/state']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/geo-location/state']);
  }

}