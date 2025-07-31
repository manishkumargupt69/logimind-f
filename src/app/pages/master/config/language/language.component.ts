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
  selector: 'app-language',
  standalone : true,
  providers : [ConfirmationService],
  imports: [MasterListComponent,ConfirmDialogModule],
  templateUrl: './language.component.html',
  styleUrls: ['./language.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class LanguageComponent {
    private router = inject(Router);
    private confirmationService = inject(ConfirmationService);
    private utilityService = inject(UtilityService);
    private config_Service = inject(ConfigService);
    private formEvents =inject(MasterFormEventsService);
    private configService = inject(MasterFieldConfigService);
  
    rowData: any[] = [];
    totalItems: number = 0;
    lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
  
    columnDefs = [
      { field: 'code', headerName: 'Code', filter: true, sortable: true },
      { field: 'name', headerName: 'Name', filter: true, sortable: true },
      { field: 'nativeName', headerName: 'Native Name', filter: true, sortable: true },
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
      { field: 'name', headerName: 'Name', filter: true, sortable: true },
      { field: 'nativeName', headerName: 'Native Name', filter: true, sortable: true }
    ]
    ngOnInit() {
      this.getData(this.lastPayload);
      this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
        if (event.master === 'language') {
          console.log(event, 'event')
          this.handleFormSubmit(event.value, event?.id);
        }
      });
      this.formEvents.formCancel$.subscribe(event => {
        if (event.master === 'language') {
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
      this.config_Service.getLanguage(apiPayload).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
    }
  
    async addData() {
      this.router.navigate(['/master-form'], {
        info: {
          master: 'language',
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
          master: 'language',
          initialValue: selected,
          returnUrl: this.router.url
        }
      });
    }
  
confirmDelete(item: any) {
  console.log('Delete triggered with:', item);
  
  let id = null;
  if (typeof item === 'string') id = item;
  else if (Array.isArray(item)) id = item[0]?.id;
  else if (item && typeof item === 'object') id = item.id;

  console.log('Resolved id:', id);
  if (!id) {
    this.utilityService.openSnackBar('Please select a row to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: 'Are you sure you want to delete this language?',
    accept: () => {
      console.log('Confirmed delete, calling API with id:', id);
      this.config_Service.deleteLanguage(id).subscribe({
        next: (res) => {
          console.log('Delete success:', res);
          this.utilityService.openSnackBar('Deleted successfully');
          this.getData(this.lastPayload);
        },
        error: (err) => {
          console.error('Delete error:', err);
          this.utilityService.openSnackBar('Error deleting');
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
        this.config_Service.updateLanguage(id, payload).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Data updated successfully')
            this.router.navigate(['/master/config/language']);
          }
        });
      } else {
        // Add
        this.config_Service.addLanguage(payload).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Data added successfully')
            this.router.navigate(['/master/config/language']);
          }
        });
      }
    }
  
    handleFormCancel() {
      this.router.navigate(['/master/config/language']);
    }
  }
