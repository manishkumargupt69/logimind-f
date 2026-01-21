import { Component, ViewEncapsulation, inject, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { MasterListComponent } from '@/shared/master-list.component';
import { ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MasterFormEventsService } from '@/shared/services/master-form-events.service';
import { MasterFieldConfigService } from '@/shared/services/master-field-config.service';
import { Subject, takeUntil } from 'rxjs';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { ProcessService } from '../process.service';

@Component({
  selector: 'app-support-ticket',
  standalone: true,
  providers: [ConfirmationService],
  imports: [MasterListComponent, ConfirmDialogModule],
  templateUrl: './support-ticket.component.html',
  styleUrl: './support-ticket.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class SupportTicketComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private processService = inject(ProcessService);
  private formEvents = inject(MasterFormEventsService);
  private fieldConfigService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showAdd = false;
  showEdit = false;
  showDelete = false;
  showView = false;
  moduleName = '';
  componentName = '';
  columnDefs = []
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

  buildPayload(extra = {}) {
    // Base payload structure
    const basePayload = {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      ...(this.lastPayload.sortBy ? { sortBy: this.lastPayload.sortBy } : { sortBy: 'createdAt' }),
      ...(this.lastPayload.sortOrder ? { sortOrder: this.lastPayload.sortOrder } : { sortOrder: 'desc' }),
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra
    };

    // Handle "Ticket Assigned" component
    if (sessionStorage.getItem('currentComponent') === 'Tickets Assigned') {
      // Get user data from localStorage
      const userDataStr = localStorage.getItem('userData');
      const userData = userDataStr?JSON.parse(userDataStr) : null;
      const userId = userData?.id;
      return {
        ...basePayload,
        filters: {
          ...basePayload.filters,
          assignedToId: {
            equals: userId
          }
        },
        include: {
          attachments: true,
          application: { select: { applicationName: true } },
          process: { select: { nameCode: true } },
          subProcess: { select: { nameCode: true } },
          reportedBy: { select: { nameCode: true } },
          resolvedBy: { select: { nameCode: true } },
          assignedTo: { select: { nameCode: true } },
          severity: { select: { codeValue: true } },
          priority: { select: { codeValue: true } },
          statusQuick: { select: { codeValue: true } },
          appEnvironment: { select: { codeValue: true } },
          history: {
            include: {
              changedByUser: { select: { nameCode: true } }
            }
          }
        }
      };
    }

    return {
      ...basePayload,
      include: {
        attachments: true,
        application: { select: { applicationName: true } },
        process: { select: { nameCode: true } },
        subProcess: { select: { nameCode: true } },
        reportedBy: { select: { nameCode: true } },
        resolvedBy: { select: { nameCode: true } },
        assignedTo: { select: { nameCode: true } },
        severity: { select: { codeValue: true } },
        priority: { select: { codeValue: true } },
        statusQuick: { select: { codeValue: true } },
        appEnvironment: { select: { codeValue: true } },
        history: {
          include: {
            changedByUser: { select: { nameCode: true } }
          }
        }
      }
    };
  }

  exportFn = (payload: any) => {
    const finalPayload = this.buildPayload(payload);
    return this.processService.getSupportTicket(finalPayload);
  };
  ngOnInit(): void {
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
    });

    this.getData(this.lastPayload);
    this.setToolbarPermissions();
  }

  onTablePayload(payload: any) {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  setToolbarPermissions() {
    const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
    this.showView = permissions.includes('read');
    this.showAdd = permissions.includes('write');
    this.showEdit = permissions.includes('write');
    this.showDelete = permissions.includes('delete');
  }

  getData(payload: any) {
    this.processService.getSupportTicket(this.buildPayload()).subscribe(response => {
      this.rowData = response?.data?.data || [];
      this.totalItems = response?.data?.totalRecords || 0;
    });
  }

  addData() {
    this.router.navigate(['/master/process/support-ticket/support-ticket-form'], {
      queryParams: {
        mode: 'add',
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
    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.openSnackBar('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/master/process/support-ticket/support-ticket-form'], {
      state: { row: selected }
    });
  }

  viewData(row: any) {
    if (!row) {
      this.processService.getSupportTicket(this.buildPayload()).subscribe(response => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
      });
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.router.navigate(['/master/process/support-ticket/support-ticket-form'], {
      state: {
        row: selected,
        viewOnly: true
      }
    });
  }

  confirmDelete(ids: string | string[]) {
    const idArray = Array.isArray(ids) ? ids : [ids];

    if (idArray.length === 0) {
      this.utilityService.openSnackBar('Please select at least one support ticket to delete.');
      return;
    }

    this.confirmationService.confirm({
      message: `Are you sure you want to delete ${idArray.length} support ticket(s)?`,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        this.processService.deleteSupportTicket(idArray).subscribe({
          next: () => {
            this.getData(this.lastPayload);
            this.utilityService.openSnackBar('Support ticket(s) deleted successfully.');
          },
          error: () => {
            this.utilityService.openSnackBar('Error deleting support ticket(s).');
          }
        });
      },
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

}
