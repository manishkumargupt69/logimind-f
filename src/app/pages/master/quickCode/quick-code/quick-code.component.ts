import { Component, ViewEncapsulation, inject } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { QuickCodeService } from '../quick-code.service';

@Component({
  selector: 'app-quick-code',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './quick-code.component.html',
  styleUrl: './quick-code.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class QuickCodeComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private quickService = inject(QuickCodeService);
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
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true
  };

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };
exportFn = (payload: any) => this.quickService.getQuickCode(payload);
  ngOnInit() {
    this.getData(this.lastPayload);
    
    this.formEvents.formSubmit$.subscribe(event => {
      if (event.master === 'quickCode') {
        this.handleFormSubmit(event.value, event?.id);
      }
    });
    
    this.formEvents.formCancel$.subscribe(event => {
      if (event.master === 'quickCode') {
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
    this.quickService.getQuickCode(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  async addData() {
    this.router.navigate(['/master/quick-code/quick-code/quick-code-form'], {
      info: {
        master: 'quickCode',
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
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/quick-code/quick-code/quick-code-form'], {
      info: {
        master: 'quickCode',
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
      message: `Are you sure you want to delete ${idArray.length} quick code(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.quickService.deleteQuickCode(idArray).subscribe({
          next: () => {
            this.utilityService.openSnackBar('Quick code(s) deleted successfully.');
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
      ...value
    };

    if (id) {
      this.quickService.updateQuickCode(id, payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Updated Successfully')
          this.router.navigate(['/master/quick-code/quick-code']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    } else {
      this.quickService.addQuickCode(payload).subscribe({
        next: () => {
          this.utilityService.openSnackBar('Data Create Successfully')
          this.router.navigate(['/master/quick-code/quick-code']);
        },
        error: (err) => {
          this.utilityService.openSnackBar(err.error.message);
        }
      });
    }
  }

  handleFormCancel() {
    this.router.navigate(['/master/quick-code/quick-code']);
  }
}
