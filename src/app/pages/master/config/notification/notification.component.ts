import { Component, inject } from '@angular/core';
import { ConfigService } from '../config.service';
import { MasterListComponent } from "@/shared/master-list.component";
import { ConfirmationService } from 'primeng/api';
import { UtilityService } from '@/layout/service/utility.service';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-notification',
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './notification.component.html',
  styleUrl: './notification.component.scss',
  providers: [ConfirmationService]
})
export class NotificationComponent {
  private config_Service = inject(ConfigService);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 15, search: '', sortBy: '', sortOrder: '' };

  columnDefs = [];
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

  gridOptions = {
    rowSelection: {
      mode: 'multiRow',
      checkboxes: true,
      headerCheckbox: true
    }
  };

  exportFn = (payload: any) => this.config_Service.getNotification(payload);

  ngOnInit() {
    this.getData(this.lastPayload);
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
    this.config_Service.getNotification(apiPayload).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  onRetryNotification(selectedRows?: any) {
    let selected = selectedRows;
    if (!selected) return;

    let ids: string[] = [];
    if (Array.isArray(selected)) {
      ids = selected.map((row: any) => row.id);
    } else if (selected?.id) {
      ids = [selected.id];
    }

    if (ids.length === 0) return;

    this.config_Service.retryNotifications({ ids }).subscribe({
      next: () => this.getData(this.lastPayload),
      error: () => {
        this.utilityService.openSnackBar('Error retrying notifications.');
      }
    });
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one notification to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} notification(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.config_Service.deleteNotifications(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Notification(s) deleted successfully.');
          },
          error: () => {
            this.utilityService.openSnackBar('Error deleting notification(s).');
          }
        });
      },
    });
  }
}
