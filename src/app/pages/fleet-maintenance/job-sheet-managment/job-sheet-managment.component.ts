import { MasterListComponent } from '@/shared/master-list.component';
import { Component, inject, OnInit } from '@angular/core';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ActivatedRoute, Router } from '@angular/router';
import { FleetMaintenanceService } from '../fleet-maintenance.service';
import { ConfirmationService, MessageService } from 'primeng/api';
import { UtilityService } from '@/layout/service/utility.service';
import type { ColDef } from 'ag-grid-community';
import { JobSheetFormService } from './job-sheet-form.service';
import { forkJoin } from 'rxjs';
import { JOB_SHEET_MANAGMENT_ENDPOINTS } from '@/apiEndPoint';
import { ApprovalHistoryConfig } from '@/shared/services/approval-history.service';

@Component({
  selector: 'app-job-sheet-managment',
  standalone: true,
  imports: [MasterListComponent, ConfirmDialogModule],
  providers: [ConfirmationService, MessageService],
  templateUrl: './job-sheet-managment.component.html',
  styleUrl: './job-sheet-managment.component.scss'
})
export class JobSheetManagmentComponent implements OnInit {
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private jobSheetService = inject(JobSheetFormService);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  printConfig = {
    endPoint: JOB_SHEET_MANAGMENT_ENDPOINTS.GET_DETAIL,
    print: true
  }

  readonly tableKey = 'JOB-SHEET';

  readonly approvalHistoryConfig: ApprovalHistoryConfig = {
    endpoint: `${JOB_SHEET_MANAGMENT_ENDPOINTS.GET_DETAIL}/:id`,
    payload: { select: { approvals: true } },
    idResolver: (row: any) => row?.id,
  };

  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = {
    page: 1, limit: 10, search: '', sortBy: '', sortOrder: ''
  };

  columnDefs: (ColDef & { isDate?: boolean; isDateTime?: boolean })[] = []

  ngOnInit(): void {
    this.getData(this.lastPayload);
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any): void {
    const finalPayload = {
      page: payload.page,
      limit: payload.limit,
      sortBy: payload.sortBy || 'createdAt',
      sortOrder: payload.sortOrder || 'desc',
      search: payload.search,
      filters: payload.filters || undefined,
      include: {}
    };

    this.jobSheetService.getJobSheet(finalPayload).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      },
      error: () => {
        this.utilityService.showError('Failed to load Job sheet data');
      }
    });
  }

  onAddAction(): void {
    this.router.navigate(['/fleet-maintenance/job-sheet/job-sheet-form'], {
      info: {
        initialValue: {},
        returnUrl: this.router.url
      }
    } as any);
  }

  onEditAction(item: any): void {
    if (!item) return;
    const selected = Array.isArray(item) ? item[0] : item;
    if (!selected || !selected.id) return;
    this.router.navigate(['/fleet-maintenance/job-sheet/job-sheet-form'], {
      info: {
        initialValue: selected,
        returnUrl: this.router.url
      }
    } as any);
  }

  onViewAction(item: any): void {
    if (!item) return;
    const selected = Array.isArray(item) ? item[0] : item;
    if (!selected || !selected.id) return;
    this.router.navigate(['/fleet-maintenance/job-sheet/job-sheet-form'], {
      info: {
        initialValue: selected,
        returnUrl: this.router.url,
        viewOnly: true
      }
    } as any);
  }

  onDeleteAction(item: any): void {
    if (!item) return;
    const selected = Array.isArray(item) ? item : [item];
    const ids = selected.map(i => typeof i === 'string' ? i : i?.id).filter(Boolean);
    if (ids.length === 0) return;

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${ids.length} Job sheet record(s)?`,
      header: 'Confirm Deletion',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        const deleteRequests = ids.map(id => this.jobSheetService.deleteJobSheet(id));
        forkJoin(deleteRequests).subscribe({
          next: () => {
            this.utilityService.showSuccess('Job sheet deleted successfully');
            this.getData(this.lastPayload);
          },
          error: () => {
            this.utilityService.showError('Failed to delete job sheet');
          }
        });
      }
    });
  }
}
