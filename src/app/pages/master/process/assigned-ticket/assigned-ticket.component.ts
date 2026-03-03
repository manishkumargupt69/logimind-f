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
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms'; // Add this import
import { DialogModule } from 'primeng/dialog'; // Add this import
import { DropdownModule } from 'primeng/dropdown'; // Add this import
import { ButtonModule } from 'primeng/button'; // Add this import
import { CommonModule } from '@angular/common'; // Add this import
import { Textarea } from 'primeng/inputtextarea';
import { environment } from 'src/environment/environment';
import { OrgService } from '../../org/org.service';
import { QuickFilterOption, QuickFilterComponent } from '@/shared/components/quick-filter/quick-filter.component';

@Component({
  selector: 'app-assigned-ticket',
  standalone: true,
  providers: [ConfirmationService],
  imports: [
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    DropdownModule,
    Textarea,
    ButtonModule,
    ReactiveFormsModule,
    QuickFilterComponent,
    CommonModule
  ],
  templateUrl: './assigned-ticket.component.html',
  styleUrl: './assigned-ticket.component.scss',
  encapsulation: ViewEncapsulation.None
})
export class AssignedTicketComponent {
  private router = inject(Router);
  private confirmationService = inject(ConfirmationService);
  private utilityService = inject(UtilityService);
  private processService = inject(ProcessService);
  private orgService = inject(OrgService);
  private formEvents = inject(MasterFormEventsService);
  private fieldConfigService = inject(MasterFieldConfigService);
  private roleManagementService = inject(RoleManagementService);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();
  private commonfunctionservice = inject(CommonFunctionService);
  private fb = inject(FormBuilder); // Add this

  rowData: any[] = [];
  totalItems: number = 0;
  lastPayload: any = { page: 1, limit: 25, search: '', sortBy: '', sortOrder: '' };
  showView = false;
  updateStatus = true;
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
  showStatusDialog = false;
  statusOptions: any[] = [];
  userOptions: any[] = [];
  statusForm: FormGroup;
  selectedTicket: any = null;
  endpoints = {
    quickCode: 'quick/search-generalCode'
  };
  activeStatusFilter: string | null = null;
  statusFilterOptions: QuickFilterOption[] = [{ label: 'All', value: null }];

  constructor() {
    // Initialize the form
    this.statusForm = this.fb.group({
      statusId: [null, Validators.required],
      assignedToId: [null],
      remarks: ['', Validators.required]
    });
  }

    private buildFilterOptionsFromResponse(data: any[]): void {
    if (this.statusFilterOptions.length > 1) return;
    const seen = new Set<string>();
    const options: QuickFilterOption[] = [{ label: 'All', value: null }];

    data.forEach(ticket => {
      const id: string = ticket.statusId;
      const label: string = ticket.status?.codeValue;
      if (id && label && !seen.has(id)) {
        seen.add(id);
        options.push({ label, value: id });
      }
    });

    this.statusFilterOptions = options;
  }

  onStatusFilterChange(statusId: string | null): void {
    this.activeStatusFilter = statusId;
    this.getData(this.lastPayload);
  }

  buildPayload(extra = {}) {
    // Base payload structure
    const userDataStr = localStorage.getItem('userData');
    const userData = userDataStr ? JSON.parse(userDataStr) : null;
    const userId = userData?.id;
    const basePayload = {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      ...(this.lastPayload.sortBy ? { sortBy: this.lastPayload.sortBy } : { sortBy: 'createdAt' }),
      ...(this.lastPayload.sortOrder ? { sortOrder: this.lastPayload.sortOrder } : { sortOrder: 'desc' }),
      ...(this.lastPayload.filters ? { filters: this.lastPayload.filters } : {}),
      ...extra,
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
        status: { select: { codeValue: true } },
        appEnvironment: { select: { codeValue: true } },
        history: {
          include: {
            changedByUser: { select: { nameCode: true } }
          }
        }
      },
      filters: {
        assignedToId: {
          equals: userId
        },
        ...(this.activeStatusFilter ? { statusId: this.activeStatusFilter } : {})
      },
    };
    return basePayload;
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
    this.updateStatus = permissions.includes('write')
  }

  getData(payload: any) {
    this.processService.getSupportTicket(this.buildPayload()).subscribe(response => {
      const data: any[] = response?.data?.data || [];
      this.rowData = data;
      this.totalItems = response?.data?.totalRecords || 0;
      this.buildFilterOptionsFromResponse(data);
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

  // New function to load status options
  loadStatusOptions(currentStatusId?: any): void {
    this.processService.getStatus({
      include: {
        nextStatusIds: {
          include: { nextStatus: { select: { codeValue: true, id: true } } }
        },
        currentStatus: { select: { codeValue: true, id: true } }
      },
      filters: {
        ...(currentStatusId ? { currentStatusId } : {})
      }
    }).subscribe((res: any) => {
      let allStatusOptions = (res?.data?.data || []).flatMap((item: any) =>
        Array.isArray(item.nextStatusIds)
          ? item.nextStatusIds.map((statusObj: any) => ({
            label: statusObj.nextStatus?.codeValue,
            value: statusObj.nextStatusId
          }))
          : []
      );
      const currentStatusObj = (res?.data?.data || []).find((item: any) => item.currentStatus);
      if (currentStatusObj && currentStatusObj.currentStatus) {
        const currentStatusOption = {
          label: currentStatusObj.currentStatus.codeValue,
          value: currentStatusObj.currentStatus.id
        };
        if (!allStatusOptions.some((opt: any) => opt.value === currentStatusOption.value)) {
          allStatusOptions = [currentStatusOption, ...allStatusOptions];
        }
      }
      this.statusOptions = allStatusOptions;
    });
  }

  loadUserOptions(): void {
    this.orgService.getUser({}).subscribe((res: any) => {
      this.userOptions = (res?.data?.data || []).map((user: any) => ({
        label: user.nameCode,
        value: user.id
      }));
    });
  }

  onStatusDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrl}${this.endpoints.quickCode}`;
    this.commonfunctionservice.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'Status' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.statusOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }

  // New function to open status update dialog
  openStatusUpdateDialog(row: any): void {
    if (!row) {
      this.utilityService.openSnackBar('Please select a row to update status.');
      return;
    }

    const selected = Array.isArray(row) ? row[0] : row;

    if (!this.commonfunctionservice.canEditByClientId(selected?.clientId)) {
      this.utilityService.openSnackBar('You are not allowed to update this record.');
      return;
    }

    this.selectedTicket = selected;
    this.loadStatusOptions(selected.statusId);
    this.loadUserOptions();
    // Pre-fill the status from selected row
    this.statusForm.patchValue({
      statusId: selected.statusId || null,
      assignedToId: selected.assignedToId || null,
      remarks: ''
    });

    this.showStatusDialog = true;
  }

  // Update the submitStatusUpdate function
  submitStatusUpdate(): void {
    if (this.statusForm.invalid) {
      this.utilityService.openSnackBar('Please fill all required fields.');
      return;
    }
    const formValue = this.statusForm.value;
    const formData = new FormData();
    const ticketId = this.selectedTicket.id;
    const dataObject = {
      statusId: formValue.statusId,
      assignedToId: formValue.assignedToId,
      remarks: formValue.remarks
    }
    formData.append('data', JSON.stringify(dataObject));

    this.processService.updateSupportTicket(ticketId, formData).subscribe({
      next: (response) => {
        this.utilityService.openSnackBar('Status updated successfully');
        this.closeStatusDialog();
        this.getData(this.lastPayload);
      },
      error: (error) => {
        this.utilityService.openSnackBar('Failed to update status');
        console.error('Error updating status:', error);
      }
    });
  }

  // New function to close dialog
  closeStatusDialog(): void {
    this.showStatusDialog = false;
    this.statusForm.reset();
    this.selectedTicket = null;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}