import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { MasterService } from '../../master.service';
import { ConfigService } from '../config.service';

@Component({
  selector: 'app-stationary',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './stationary.component.html',
  styleUrl: './stationary.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class StationaryComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private config_Service = inject(ConfigService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
  private masterService = inject(MasterService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  columnDefs = [];
  defaultColDef = {
    resizable: true,
    editable: true,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => this.config_Service.getStationaries(payload);

  ngOnInit() {
    this.getData(this.lastPayload);

    this.formEvents.formSubmit$.subscribe(event => {
      if (event.master === 'stationary') {
        this.handleFormSubmit(event.value, event?.id);
      }
    });

    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'stationary') {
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
      ...(payload.sortBy ? { sortBy: payload.sortBy } : {}),
      ...(payload.sortOrder ? { sortOrder: payload.sortOrder } : {}),
      ...(payload.filters ? { filters: payload.filters } : {}),
        include: {
        bookType:  true  ,
        bookFor: true  ,
        nature: true,
        status: true ,

      }
    };

    this.config_Service.getStationaries(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData() {
    this.router.navigate(['/master/config/stationary/stationary-form'], {
      info: {
        master: 'stationary',
        initialValue: {},
        returnUrl: this.router.url
      }
    });
  }

  editData(row: any) {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to edit.');
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;

    this.router.navigate(['/master/config/stationary/stationary-form'], {
      info: {
        master: 'stationary',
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
      this.utilityService.openSnackBar('Please select at least one stationary item to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} stationary item(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.config_Service.deleteStationaries(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Stationary item(s) deleted successfully');
            this.getData(this.lastPayload);
          },
          error: (err) => {
            this.utilityService.openSnackBar(err.error.message);
          }
        });
      },
    });
  }

handleFormSubmit(value: any, id: any) {
  const payload = {
    ...value,
    startDate: value.startDate ? new Date(value.startDate).toISOString() : null,
    endDate: value.endDate ? new Date(value.endDate).toISOString() : null
  };

  if (id) {
    this.config_Service.updateStationary(id, payload).subscribe({
      next: () => {
        this.utilityService.openSnackBar('Data Updated Successfully');
        this.router.navigate(['/master/config/stationary']);
      },
      error: (err) => {
        this.utilityService.openSnackBar(err.error.message);
      }
    });
  } else {
    this.config_Service.addStationary(payload).subscribe({
      next: () => {
        this.utilityService.openSnackBar('Data Created Successfully');
        this.router.navigate(['/master/config/stationary']);
      },
      error: (err) => {
        this.utilityService.openSnackBar(err.error.message);
      }
    });
  }
}

  handleFormCancel() {
    this.router.navigate(['/master/stationary']);
  }
}
