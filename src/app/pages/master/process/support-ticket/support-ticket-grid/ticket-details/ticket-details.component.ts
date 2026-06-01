import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, signal } from '@angular/core';
import { Ticket, TicketAttachment, TicketManagerService } from '../support-ticket-grid.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-ticket-details',
  imports: [CommonModule],
  templateUrl: './ticket-details.component.html',
  styleUrl: './ticket-details.component.scss'
})
export class TicketDetailsComponent {
  /** The shared ticket manager service instance passed from the parent */
  @Input({ required: true }) ticketManager!: TicketManagerService;

  /** UI interaction states – local to the details pane */
  isAssignDropdownOpen = signal<boolean>(false);
  isStatusDropdownOpen = signal<boolean>(false);
  isFileDragging = signal<boolean>(false);

  /** Static options */
  assignees = [
    { name: 'Ashish Aggarwal', short: 'Ashish A.', avatar: 'AA', color: 'bg-indigo-500' },
    { name: 'Sourav Sharma',   short: 'Sourav S.', avatar: 'SS', color: 'bg-teal-500'   },
    { name: 'John Doe',        short: 'John D.',   avatar: 'JD', color: 'bg-orange-500'  }
  ];

  statuses = ['Draft', 'Assigned', 'InProgress', 'Testing', 'Resolved', 'Closed'];

  // ── Actions ───────────────────────────────────────────────────────────────

  openEditDrawer(): void {
    console.log('Open Edit Drawer for:', this.ticketManager.selectedTicketId());
  }

  openCreateDrawer(): void {
    console.log('Open Create Drawer clicked');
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
}
