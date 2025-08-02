import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { ConfigService } from '../config.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { take } from 'rxjs';
// import { themeQuartz } from 'ag-grid-community';
// import type { RowSelectionOptions } from 'ag-grid-community';

@Component({
  selector: 'app-financial-year',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './financial-year.component.html',
  styleUrl: './financial-year.component.scss',
  encapsulation: ViewEncapsulation.None
})

export class FinancialYearComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private config_Service = inject(ConfigService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };

  columnDefs = [
   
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

  fields = [
    { field: 'code', headerName: 'Code', filter: true, sortable: true },
    { field: 'label', headerName: 'Label', filter: true, sortable: true },
    { field: 'startDate', headerName: 'Start Date', filter: true, sortable: true },
    { field: 'endDate', headerName: 'End Date', filter: true, sortable: true }
  ];

  ngOnInit() {
    this.getData(this.lastPayload);
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'financialYear') {
        console.log(event, 'event')
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'financialYear') {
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
      ...(payload.filters ? { filters: payload.filters } : {})
    };
    this.config_Service.getFinancialYear(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/config/financial-year/financial-year-form'], {
      info: {
        master: 'financialYear',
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
    this.router.navigate(['/master/config/financial-year/financial-year-form'], {
      info: {
        master: 'financialYear',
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
    this.utilityService.openSnackBar('Please select at least one financial year to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${idArray.length} financial year(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      this.config_Service.deleteFinancialYear(idArray).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Financial year(s) deleted successfully.');
          this.getData(this.lastPayload);
        },
        error: (err) => {
          console.error('Delete API error:', err);
          this.utilityService.openSnackBar('Error deleting financial year(s).');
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
      this.config_Service.updateFinancialYear(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully')
          this.router.navigate(['/master/config/financial-year']);
        }
      });
    } else {
      // Add
      this.config_Service.addFinancialYear(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully');
          this.router.navigate(['/master/config/financial-year']);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/config/financial-year']);
  }

}