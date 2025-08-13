import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { take } from 'rxjs';
import { MasterService } from '../../master.service';
import { GhuService } from '../ghu.service';

@Component({
  selector: 'app-cus-ghumap',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './cus-ghumap.component.html',
  styleUrl: './cus-ghumap.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class CusGHUMapComponent {
    private router = inject(Router);
    private confirmationService = inject(ConfirmationService);
    private utilityService = inject(UtilityService);
    private ghuService = inject(GhuService);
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
  exportFn = (payload: any) => this.ghuService.getGHU(payload);
    ngOnInit() {
      this.getData(this.lastPayload);
      this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
        if (event.master === 'cusGhuMap') {
          console.log(event, 'event')
          this.handleFormSubmit(event.value, event?.id);
        }
      });
      this.formEvents.formCancel$.subscribe(event => {
        if (event.master === 'cusGhuMap') {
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
      this.ghuService.getCusGHUMap(apiPayload).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
    }
  
   async addData() {
      this.router.navigate(['/master/ghu/cus-ghu-map/cus-ghu-map-form'], {
        info: {
          master: 'cusGhuMap',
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
      this.router.navigate(['/master/ghu/cus-ghu-map/cus-ghu-map-form'], {
        info: {
          master: 'cusGhuMap',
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
        this.utilityService.openSnackBar('Please select at least one customer to delete.');
        return;
      }
  
      this.confirmationService.confirm({
        message: `Are you sure you want to delete ${idArray.length} customer ghu mapping(s)?`,
        header: 'Delete Confirmation',
        icon: 'pi pi-exclamation-triangle',
        accept: () => {
          console.log('Deleting cus ghu map IDs:', idArray);
          this.ghuService.deleteCusGHUMap(idArray).subscribe({
            next: () => {
              this.utilityService.openSnackBar('Customer ghu mapping(s) deleted successfully');
              this.getData(this.lastPayload);
            },
            error: (err) => {
              console.error('Delete API error:', err);
              this.utilityService.openSnackBar('Error deleting customer ghu mapping(s).');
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
        this.ghuService.updateCusGHUMap(id, payload).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Data Updated Successfully');
            this.router.navigate(['/master/ghu/cus-ghu-map']);
          }
        });
      } else {
        // Add
        this.ghuService.addCusGHUMap(payload).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Data Create Successfully');
            this.router.navigate(['/master/ghu/cus-ghu-map']);
          }
        });
      }
    }
  
    handleFormCancel() {
      this.router.navigate(['/master/ghu/cus-ghu-map']);
    }
  
}  