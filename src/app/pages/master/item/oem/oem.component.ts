import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { ItemService } from '../item.service';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { take } from 'rxjs';

@Component({
  selector: 'app-oem',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './oem.component.html',
  styleUrl: './oem.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class OemComponent {

  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private itemService = inject(ItemService);
  private formEvents = inject(MasterFormEventsService);
  private configService = inject(MasterFieldConfigService);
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
    this.formEvents.formSubmit$.pipe(take(1)).subscribe(event => {
      if (event.master === 'oem') {
        console.log(event, 'event')
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'oem') {
        this.handleFormCancel();
      }
    });
  }

  onTablePayload(payload: any) {
    this.lastPayload = payload;
    this.getData(payload);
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
    this.itemService.getOem(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/item/oem/oem-form'], {
      info: {
        master: 'oem',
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
    this.router.navigate(['/master/item/oem/oem-form'], {
      info: {
        master: 'oem',
        initialValue: selected,
        returnUrl: this.router.url
      }
    });
  }

  confirmDelete(id: any) {
    console.log('Delete called with id:', id);
    if (!id) {
      this.utilityService.openSnackBar('Please select a row to delete.');
      return;
    }
    this.confirmationService.confirm({
      message: 'Are you sure you want to delete this oem?',
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.itemService.deleteOem(id).subscribe({
          next: (response) => {
            this.getData(this.lastPayload);
          },
          error: (err) => {
            console.error('Delete API error:', err);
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
      this.itemService.updateOem(id, payload).subscribe({
        next: () => {
          this.router.navigate(['/master/item/oem']);
        }
      });
    } else {
      // Add
      this.itemService.addOem(payload).subscribe({
        next: () => {
          this.router.navigate(['/master/item/oem']);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/item/oem']);
  }

}
