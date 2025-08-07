import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { ConfirmationService } from 'primeng/api';
import { ConfigService } from '../config.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { take } from 'rxjs';
import { Subscription } from 'rxjs';

// import { themeQuartz } from 'ag-grid-community';
// import type { RowSelectionOptions } from 'ag-grid-community';

@Component({
  selector: 'app-process-level',
  standalone:true,
  providers: [ConfirmationService],
  imports: [MasterListComponent,ConfirmDialogModule],
  templateUrl: './process-level.component.html',
  styleUrl: './process-level.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class ProcessLevelComponent {
    private router = inject(Router);
    private confirmationService = inject(ConfirmationService);
    private utilityService = inject(UtilityService);
    private config_Service = inject(ConfigService);
    private formEvents = inject(MasterFormEventsService);
    private configService = inject(MasterFieldConfigService);  
  private formSubmitSub?: Subscription;

    rowData: any[] = [];
    totalItems: number = 0;
    lastPayload: any = { page: 1, limit: 10, search: '', sortBy: '', sortOrder: '' };
  
    columnDefs = [
      { field: 'processName', headerName: 'Process Name', filter: true, sortable: true },
      { field: 'subProcess', headerName: 'Sub Process', filter: true, sortable: true },
      { field: 'parameterName', headerName: 'Parameter Name', filter: true, sortable: true },
      { field: 'parameterValue', headerName: 'Parameter Value', filter: true, sortable: true },
      { field: 'impact', headerName: 'Impact', filter: true, sortable: true },
      { field: 'remark', headerName: 'Remark', filter: true, sortable: true },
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
      { field: 'processName', headerName: 'Process Name', filter: true, sortable: true },
      { field: 'subProcess', headerName: 'Sub Process', filter: true, sortable: true },
      { field: 'parameterName', headerName: 'Parameter Name', filter: true, sortable: true },
      { field: 'parameterValue', headerName: 'Parameter Value', filter: true, sortable: true },
      { field: 'impact', headerName: 'Impact', filter: true, sortable: true },
      { field: 'remark', headerName: 'Remark', filter: true, sortable: true }
    ];
  
ngOnInit() {
  this.getData(this.lastPayload);
  this.subscribeToFormSubmit();
  this.subscribeToFormCancel();
}
private subscribeToFormSubmit() {
  this.formSubmitSub?.unsubscribe(); // clean up existing sub
  this.formSubmitSub = this.formEvents.formSubmit$.subscribe(event => {
    if (event.master === 'processLevel') {
      console.log('✅ Received formSubmit event in ProcessLevelComponent:', event);
      this.handleFormSubmit(event.value, event?.id);
    }
  });
}

private subscribeToFormCancel() {
  this.formEvents.formCancel$.subscribe(event => {
    if (event.master === 'processLevel') {
      this.handleFormCancel();
    }
  });
}
ngOnDestroy() {
  this.formSubmitSub?.unsubscribe();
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
      this.config_Service.getProcessLevel(apiPayload).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
    }
  
      async addData() {
    this.router.navigate(['/master/config/process-level/process-level-form'], {
      info: {
        master: 'processLevel',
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
    this.router.navigate(['/master/config/process-level/process-level-form'], {
      info: {
        master: 'processLevel',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }
  
confirmDelete(items: any[] | any | string) {
  const idArray = Array.isArray(items)
    ? items.map((item: any) => item?.id ?? item).filter(Boolean)
    : typeof items === 'string'
    ? [items]
    : items?.id
    ? [items.id]
    : [];

  if (!idArray.length) {
    this.utilityService.openSnackBar('Please select at least one row to delete.');
    return;
  }

  this.confirmationService.confirm({
    message: `Are you sure you want to delete ${idArray.length} process level(s)?`,
    header: 'Delete Confirmation',
    icon: 'pi pi-exclamation-triangle',
    accept: () => {
      this.config_Service.deleteProcessLevel(idArray).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Process level(s) deleted successfully.');
          this.getData(this.lastPayload);
        },
        error: (err) => {
          console.error('Delete API error:', err);
          this.utilityService.openSnackBar('Error deleting process level(s).');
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
        this.config_Service.updateProcessLevel(id, payload).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Data Updated Successfully');
            this.router.navigate(['/master/config/process-level']);
          }
        });
      } else {
        // Add
        this.config_Service.addProcessLevel(payload).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Data Create Successfully');
            this.router.navigate(['/master/config/process-level']);
          }
        });
      }
    }

    handleFormCancel() {
      this.router.navigate(['/master/config/process-level']);
    }  
  
}
