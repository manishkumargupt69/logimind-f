import { TranslationService } from '@/core/i18n/translation.service';
import { CommonModule, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, signal, inject, Output, EventEmitter } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '@/layout/service/utility.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { Ticket, TicketAttachment, TicketManagerService } from '../ticket-grid.component';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { environment } from 'src/environment/environment';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { TextareaModule } from 'primeng/textarea';
import { TooltipModule } from 'primeng/tooltip';
import { WheelScrollDirective } from '@/shared/directives/wheel-scroll.directive';
import { AdminService } from '@/pages/masterData/admin/admin.service';
import { TicketService } from '@/pages/operations/ticket/ticket.service';
import { ConfigurationService } from '@/pages/masterData/configuration/configuration.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-ticket-details',
  imports: [
    CommonModule,
    DatePipe,
    ReactiveFormsModule,
    DialogModule,
    DropdownModule,
    TableModule,
    TagModule,
    ButtonModule,
    TextareaModule,
    TooltipModule,
    WheelScrollDirective
  ],
  templateUrl: './ticket-details.component.html',
  styleUrl: './ticket-details.component.scss'
})

export class TicketDetailsComponent {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  /** The shared ticket manager service instance passed from the parent */
  @Input({ required: true }) ticketManager!: TicketManagerService;

  @Input() showEdit: boolean = false;
  @Input() showAssign: boolean = false;
  @Input() showUpdateStatus: boolean = false;
  @Input() showHistory: boolean = false;
  @Input() showView: boolean = true;
  @Input() pageType: 'support' | 'assigned' | 'my' = 'support';
  @Input() isCollapsed: boolean = false;

  @Output() ticketUpdated = new EventEmitter<void>();
  @Output() statusUpdateClick = new EventEmitter<Ticket>();
  @Output() viewClick = new EventEmitter<Ticket>();
  @Output() editClick = new EventEmitter<Ticket>();
  @Output() assignClick = new EventEmitter<Ticket>();
  @Output() historyClick = new EventEmitter<Ticket>();
  @Output() toggleCollapse = new EventEmitter<void>();
  @Output() backToQueue = new EventEmitter<void>();

  private router = inject(Router);
  private utilityService = inject(UtilityService);
  private commonFunctionService = inject(CommonFunctionService);
  private fb = inject(FormBuilder);
  private adminService = inject(AdminService);
  private ticketService = inject(TicketService);
  private configurationService = inject(ConfigurationService);

  /** UI interaction states – local to the details pane */
  isAssignDropdownOpen = signal<boolean>(false);
  isStatusDropdownOpen = signal<boolean>(false);
  isFileDragging = signal<boolean>(false);

  // Modals visibility state
  showAssignDialog = false;
  showUpdateStatusDialog = false;
  showHistoryDialog = false;

  // Forms state
  assignForm = this.fb.group({
    assignedToId: [null, Validators.required],
    remarks: ['', Validators.required]
  });

  updateStatusForm = this.fb.group({
    statusId: [null, Validators.required],
    remarks: ['', Validators.required]
  });

  userOptions: any[] = [];
  statusOptions: any[] = [];
  selectedTicketForModal: any = null;
  selectedHistory: any[] = [];

  endpoints = {
    user: 'user/search-user',
    quickCode: 'quick/search-generalCode'
  };

  /** Static options */
  assignees = [
    { name: 'Ashish Aggarwal', short: 'Ashish A.', avatar: 'AA', color: 'bg-indigo-500' },
    { name: 'Sourav Sharma', short: 'Sourav S.', avatar: 'SS', color: 'bg-teal-500' },
    { name: 'John Doe', short: 'John D.', avatar: 'JD', color: 'bg-orange-500' }
  ];

  statuses = ['Draft', 'Assigned', 'InProgress', 'Testing', 'Resolved', 'Closed'];

  // ── Actions ───────────────────────────────────────────────────────────────

  private persistCurrentSelection(id: string): void {
    try {
      const pageKey = this.pageType || 'support';
      sessionStorage.setItem(`ticket_grid_selected_id_${pageKey}`, id);
      sessionStorage.setItem('ticket_grid_selected_id_last', id);
    } catch {
      // ignore storage access errors
    }
  }

  onView(): void {
    const selected = this.ticketManager.selectedTicket();
    if (!selected) return;
    this.persistCurrentSelection(selected.id);
    if (this.viewClick.observed) {
      this.viewClick.emit(selected);
      return;
    }
    this.router.navigate(['/operations/ticket/support-ticket/support-ticket-form'], {
      state: { row: selected, viewOnly: true, returnUrl: this.router.url }
    });
  }

  onEdit(): void {
    const selected = this.ticketManager.selectedTicket();
    if (!selected) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }
    this.persistCurrentSelection(selected.id);
    if (this.editClick.observed) {
      this.editClick.emit(selected);
      return;
    }
    if (!this.commonFunctionService.canEditByClientId(selected.clientId)) {
      this.utilityService.showWarn('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/operations/ticket/support-ticket/support-ticket-form'], {
      state: { row: selected, returnUrl: this.router.url }
    });
  }

  onUpdateStatus(ticket: Ticket): void {
    if (this.statusUpdateClick.observed) {
      this.statusUpdateClick.emit(ticket);
      return;
    }
    this.openStatusModal(ticket);
  }

  onAssign(ticket: Ticket): void {
    if (this.assignClick.observed) {
      this.assignClick.emit(ticket);
      return;
    }
    this.openAssignModal(ticket);
  }

  onHistory(ticket: Ticket): void {
    if (this.historyClick.observed) {
      this.historyClick.emit(ticket);
      return;
    }
    this.openHistoryDialog(ticket);
  }

  openCreateDrawer(): void {
    this.router.navigate(['/operations/ticket/support-ticket/support-ticket-form'], {
      queryParams: { mode: 'add', returnUrl: this.router.url }
    });
  }

  onFileSelected(event: Event): void {
    const files = (event.target as HTMLInputElement).files;
    if (files && files.length > 0) {
      this.attachMockFile(files[0].name);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isFileDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isFileDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isFileDragging.set(false);
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.attachMockFile(files[0].name);
    }
  }

  private attachMockFile(fileName: string): void {
    const selectedId = this.ticketManager.selectedTicketId();
    if (!selectedId) return;
    this.ticketManager.tickets.update((list: Ticket[]) =>
      list.map((t: Ticket) => {
        if (t.id === selectedId) {
          const newAttachment: TicketAttachment = {
            id: 'att-' + Date.now(),
            attachmentUrl: fileName,
            createdByRole: 'Operator'
          };
          return { ...t, attachments: [...(t.attachments || []), newAttachment] };
        }
        return t;
      })

    );
  }

  formatChanges(changesJson: string): string {
    try {
      const parsed = JSON.parse(changesJson);
      const labelMap: Record<string, string> = {
        action: 'Action',
        ticketNumber: 'Ticket No.',
        statusId: 'Status',
        assignedToId: 'Assigned To',
        RCA: 'RCA',
        solutionProvide: 'Solution',
        repeat: 'Repeat'
      };

      return Object.entries(parsed)
        .map(([key, val]: [string, unknown]) => {
          const label = labelMap[key] ?? key;
          const v = val as { from?: unknown; to?: unknown } | unknown;
          const from =
            v !== null && typeof v === 'object' && 'from' in (v as object)
              ? String((v as { from?: unknown }).from ?? '')
              : '';
          const to =
            v !== null && typeof v === 'object' && 'to' in (v as object)
              ? String((v as { to?: unknown }).to ?? '')
              : String(v);
          return `${label}: Changed from "${from}" to "${to}"`;
        })

        .join(', ');
    } catch {
      return changesJson || 'Modified properties';
    }
  }

  parseChanges(changesJson: string): { label: string; from: string; to: string }[] {
    try {
      const parsed = JSON.parse(changesJson);
      const labelMap: Record<string, string> = {
        action: 'Action',
        ticketNumber: 'Ticket No.',
        statusId: 'Status',
        assignedToId: 'Assigned To',
        RCA: 'RCA',
        solutionProvide: 'Solution',
        repeat: 'Repeat',
      };

      return Object.entries(parsed).map(([key, val]: [string, any]) => ({
        label: labelMap[key] ?? key,
        from: val?.from !== undefined ? String(val.from) : '',
        to: val?.to !== undefined ? String(val.to) : String(val),
      }));
    } catch {
      return [{ label: 'Change', from: '', to: changesJson }];
    }
  }

  getStatusSeverity(status: string): string {
    const map: Record<string, string> = {
      Draft: 'secondary',
      Assigned: 'info',
      Open: 'warning',
      Resolved: 'success',
      Closed: 'danger',
    };
    return map[status] ?? 'info';
  }

  getStatusBadgeClass(status: string): string {
    const map: Record<string, string> = {
      Draft: 'bg-slate-100 text-slate-600 border-slate-300',
      Assigned: 'bg-blue-50 text-blue-700 border-blue-200',
      InProgress: 'bg-amber-50 text-amber-700 border-amber-200',
      Testing: 'bg-purple-50 text-purple-700 border-purple-200',
      Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Closed: 'bg-red-50 text-red-600 border-red-200',
    };
    return map[status] || 'bg-slate-100 text-slate-500 border-slate-200';
  }

  getStatusDotClass(status: string): string {
    const map: Record<string, string> = {
      Draft: 'bg-slate-400',
      Assigned: 'bg-blue-500',
      InProgress: 'bg-amber-500',
      Testing: 'bg-purple-500',
      Resolved: 'bg-emerald-500',
      Closed: 'bg-red-400',
    };
    return map[status] || 'bg-slate-400';
  }

  getSeverityBadgeClass(severity: string): string {
    const map: Record<string, string> = {
      Critical: 'bg-red-50 text-red-700 border-red-300',
      High: 'bg-orange-50 text-orange-700 border-orange-200',
      Medium: 'bg-yellow-50 text-yellow-700 border-yellow-200',
      Low: 'bg-slate-50 text-slate-600 border-slate-200',
    };
    return map[severity] || 'bg-slate-50 text-slate-500 border-slate-200';
  }

  getPriorityDotClass(priority: string): string {
    const map: Record<string, string> = {
      High: 'text-amber-500',
      Medium: 'text-indigo-500',
      Low: 'text-slate-400',
    };
    return map[priority] || 'text-slate-400';
  }

  openAssignModal(ticket: any): void {
    this.selectedTicketForModal = ticket;
    this.loadUserOptions();
    this.assignForm.patchValue({
      assignedToId: ticket.assignedToId || null,
      remarks: ''
    });
    this.assignForm.markAsPristine();
    this.assignForm.markAsUntouched();
    this.showAssignDialog = true;
  }

  closeAssignDialog(): void {
    this.showAssignDialog = false;
    this.assignForm.reset();
    this.selectedTicketForModal = null;
  }

  loadUserOptions(): void {
    if (!this.selectedTicketForModal) return;
    this.adminService.getUser({
      filters: {
        departmentId: { equals: this.selectedTicketForModal.departmentId }
      }
    }).subscribe((res: any) => {
      this.userOptions = (res?.data?.data || []).map((user: any) => ({
        label: user.nameCode,
        value: user.id
      }));
    });
  }

  onUserDropdownTypeahead(event: any): void {
    if (!this.selectedTicketForModal) return;
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.user}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint, searchTerm, 'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc', filters: { departmentId: { equals: this.selectedTicketForModal.departmentId } } }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.userOptions = arr.map((s: any) => ({ value: s.id, label: s.nameCode }));
    });
  }

  submitAssignTo(): void {
    if (this.assignForm.invalid || !this.selectedTicketForModal) {
      this.utilityService.showWarn('Please fill all required fields.');
      return;
    }
    const formValue = this.assignForm.value;
    const formData = new FormData();
    formData.append('data', JSON.stringify({
      assignedToId: formValue.assignedToId,
      remarks: formValue.remarks
    }));
    this.ticketService.updateSupportTicket(this.selectedTicketForModal.id, formData).subscribe({
      next: () => {
        this.utilityService.showSuccess('Assignee updated successfully.');
        this.closeAssignDialog();
        this.ticketUpdated.emit();
      }
    });
  }

  openStatusModal(ticket: any): void {
    this.selectedTicketForModal = ticket;
    this.loadStatusOptions(ticket.statusId);
    this.updateStatusForm.patchValue({
      statusId: ticket.statusId || null,
      remarks: ''
    });
    this.updateStatusForm.markAsPristine();
    this.updateStatusForm.markAsUntouched();
    this.showUpdateStatusDialog = true;
  }

  closeUpdateStatusDialog(): void {
    this.showUpdateStatusDialog = false;
    this.updateStatusForm.reset();
    this.selectedTicketForModal = null;
  }

  openHistoryDialog(ticket: Ticket): void {
    this.selectedHistory = ticket.history || [];
    this.showHistoryDialog = true;
  }

  closeHistoryDialog(): void {
    this.showHistoryDialog = false;
    this.selectedHistory = [];
  }

  loadStatusOptions(currentStatusId?: any): void {
    this.configurationService.getStatus({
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

  onStatusDropdownTypeahead(event: any): void {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(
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

  submitUpdateStatus(): void {
    if (this.updateStatusForm.invalid || !this.selectedTicketForModal) {
      this.utilityService.showWarn('Please fill all required fields.');
      return;
    }
    const formValue = this.updateStatusForm.value;
    const formData = new FormData();
    formData.append('data', JSON.stringify({
      statusId: formValue.statusId,
      remarks: formValue.remarks
    }));

    this.ticketService.updateSupportTicket(this.selectedTicketForModal.id, formData).subscribe({
      next: () => {
        this.utilityService.showSuccess('Status updated successfully.');
        this.closeUpdateStatusDialog();
        this.ticketUpdated.emit();
      }
    });
  }
}




