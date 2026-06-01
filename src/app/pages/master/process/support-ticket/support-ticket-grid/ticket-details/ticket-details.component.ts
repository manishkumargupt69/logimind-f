import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, signal, inject, Output, EventEmitter } from '@angular/core';
import { Router } from '@angular/router';
import { UtilityService } from '@/layout/service/utility.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { Ticket, TicketAttachment, TicketManagerService } from '../support-ticket-grid.component';
import { OrgService } from '@/pages/master/org/org.service';
import { ProcessService } from '@/pages/master/process/process.service';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { environment } from 'src/environment/environment';
import { DialogModule } from 'primeng/dialog';
import { DropdownModule } from 'primeng/dropdown';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { TextareaModule } from 'primeng/textarea';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-ticket-details',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DialogModule,
    DropdownModule,
    TableModule,
    TagModule,
    ButtonModule,
    TextareaModule
  ],
  templateUrl: './ticket-details.component.html',
  styleUrl: './ticket-details.component.scss'
})
export class TicketDetailsComponent {
  /** The shared ticket manager service instance passed from the parent */
  @Input({ required: true }) ticketManager!: TicketManagerService;

  @Output() ticketUpdated = new EventEmitter<void>();

  private router = inject(Router);
  private utilityService = inject(UtilityService);
  private commonFunctionService = inject(CommonFunctionService);
  private fb = inject(FormBuilder);
  private orgService = inject(OrgService);
  private processService = inject(ProcessService);

  /** UI interaction states – local to the details pane */
  isAssignDropdownOpen = signal<boolean>(false);
  isStatusDropdownOpen = signal<boolean>(false);
  isFileDragging = signal<boolean>(false);

  // Modals visibility state
  showAssignDialog = false;
  showUpdateStatusDialog = false;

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

  endpoints = {
    user: 'user/search-user',
    quickCode: 'quick/search-generalCode'
  };

  /** Static options */
  assignees = [
    { name: 'Ashish Aggarwal', short: 'Ashish A.', avatar: 'AA', color: 'bg-indigo-500' },
    { name: 'Sourav Sharma',   short: 'Sourav S.', avatar: 'SS', color: 'bg-teal-500'   },
    { name: 'John Doe',        short: 'John D.',   avatar: 'JD', color: 'bg-orange-500'  }
  ];

  statuses = ['Draft', 'Assigned', 'InProgress', 'Testing', 'Resolved', 'Closed'];

  // ── Actions ───────────────────────────────────────────────────────────────

  onEdit(): void {
    const selected = this.ticketManager.selectedTicket();
    if (!selected) {
      this.utilityService.showWarn('Please select a row to edit.');
      return;
    }
    if (!this.commonFunctionService.canEditByClientId(selected.clientId)) {
      this.utilityService.showWarn('You are not allowed to edit this record.');
      return;
    }
    this.router.navigate(['/master/process/support-ticket/support-ticket-form'], {
      state: { row: selected }
    });
  }

  openCreateDrawer(): void {
    this.router.navigate(['/master/process/support-ticket/support-ticket-form'], {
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
    this.orgService.getUser({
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
    this.processService.updateSupportTicket(this.selectedTicketForModal.id, formData).subscribe({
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

    this.processService.updateSupportTicket(this.selectedTicketForModal.id, formData).subscribe({
      next: () => {
        this.utilityService.showSuccess('Status updated successfully.');
        this.closeUpdateStatusDialog();
        this.ticketUpdated.emit();
      }
    });
  }
}
