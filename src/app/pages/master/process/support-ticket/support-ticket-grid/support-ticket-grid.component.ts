import { CommonModule } from '@angular/common';
import { Component, Input, signal, computed, WritableSignal, Signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { TicketCardComponent } from './ticket-card/ticket-card.component';
import { TicketDetailsComponent } from './ticket-details/ticket-details.component';
import { TicketChatComponent } from './ticket-chat/ticket-chat.component';

export interface TicketAttachment {
  id: string;
  attachmentUrl: string;
  createdByRole: string;
}

export interface TicketHistory {
  id: string;
  changedByName: string;
  changedAt: string;
  changes: string;
}

export interface Ticket {
  id: string;
  ticketNumber: string;
  typeSummary: string;
  type: string;
  status: { codeValue: string };
  priority: { codeValue: string };
  severity: { codeValue: string };
  application?: { applicationName: string };
  typeDetails: string;
  RCA?: string;
  solutionProvide?: string;
  appEnvironment?: { codeValue: string };
  appUrl?: string;
  createdBy: string;
  assignedTo: { nameCode: string } | null;
  department?: { nameCode: string };
  process?: { nameCode: string };
  subProcess?: { nameCode: string };
  attachments?: TicketAttachment[];
  history?: TicketHistory[];
}

export interface ChatMessage {
  sender: string;
  changedAt: string;
  message: string;
}

export class TicketManagerService {
  tickets: WritableSignal<Ticket[]> = signal<Ticket[]>([]);

  selectedTicketId: WritableSignal<string | null> = signal<string | null>(null);

  selectedTicket: Signal<Ticket | null> = computed<Ticket | null>(() => {
    const list = this.tickets();
    const selectedId = this.selectedTicketId();
    return list.find((t: Ticket) => t.id === selectedId) || null;
  });

  chatMessagesMap: WritableSignal<Record<string, ChatMessage[]>> = signal<Record<string, ChatMessage[]>>({});

  getAssignedCode(ticket: Ticket): string {
    return ticket?.assignedTo?.nameCode || 'Unassigned';
  }

  assignAgent(agentName: string, agentShort: string): void {
    const selectedId = this.selectedTicketId();
    if (!selectedId) return;
    this.tickets.update((list: Ticket[]) => list.map((t: Ticket) => {
      if (t.id === selectedId) {
        const newAgent = agentName ? { nameCode: agentName } : null;
        const newHistory: TicketHistory[] = [
          {
            id: 'h-' + Date.now(),
            changedByName: 'Operator',
            changedAt: new Date().toLocaleString(),
            changes: `{"assignedToId":{"from":"${t.assignedTo?.nameCode || 'Unassigned'}","to":"${agentName || 'Unassigned'}"}}`
          },
          ...(t.history || [])
        ];
        return { ...t, assignedTo: newAgent, history: newHistory };
      }
      return t;
    }));
  }

  updateStatus(statusValue: string): void {
    const selectedId = this.selectedTicketId();
    if (!selectedId) return;
    this.tickets.update((list: Ticket[]) => list.map((t: Ticket) => {
      if (t.id === selectedId) {
        const prevStatus = t.status.codeValue;
        const newHistory: TicketHistory[] = [
          {
            id: 'h-' + Date.now(),
            changedByName: 'Operator',
            changedAt: new Date().toLocaleString(),
            changes: `{"statusId":{"from":"${prevStatus}","to":"${statusValue}"}}`
          },
          ...(t.history || [])
        ];
        return { ...t, status: { ...t.status, codeValue: statusValue }, history: newHistory };
      }
      return t;
    }));
  }

  getStatusStyle(status: string): { dot: string } {
    const map: Record<string, { dot: string }> = {
      Draft: { dot: 'bg-slate-400' },
      Assigned: { dot: 'bg-blue-400' },
      InProgress: { dot: 'bg-amber-500' },
      Testing: { dot: 'bg-purple-500' },
      Resolved: { dot: 'bg-emerald-500' },
      Closed: { dot: 'bg-slate-600' }
    };
    return map[status] || { dot: 'bg-slate-450' };
  }

  getTypeStyle(type: string): { bg: string; text: string; border: string } {
    const map: Record<string, { bg: string; text: string; border: string }> = {
      BUG: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
      ENHANCEMENT: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
      DATA_REQUEST: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
      Critical: { bg: 'bg-red-100', text: 'text-red-800', border: 'border-red-300' },
      High: { bg: 'bg-orange-100', text: 'text-orange-800', border: 'border-orange-300' },
      Medium: { bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-300' },
      Low: { bg: 'bg-slate-100', text: 'text-slate-800', border: 'border-slate-350' }
    };
    return map[type] || { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' };
  }
}

@Component({
  // changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-support-ticket-grid',
  imports: [CommonModule, ReactiveFormsModule, TicketCardComponent, TicketDetailsComponent, TicketChatComponent],
  templateUrl: './support-ticket-grid.component.html',
  styleUrl: './support-ticket-grid.component.scss'
})
export class SupportTicketGridComponent {
  // Ticket Manager Service instance (state holder)
  ticketManager = new TicketManagerService();

  /** Receives real ticket data from the parent SupportTicketComponent */
  @Input() set tickets(data: Ticket[]) {
    this.ticketManager.tickets.set(data ?? []);
    // Auto-select the first ticket whenever data changes
    const first = data?.[0];
    if (first) {
      this.ticketManager.selectedTicketId.set(first.id);
    }
  }

  // Filters State
  isFilterDropdownOpen = signal<boolean>(false);
  filterType = signal<string>('all');
  filterStatus = signal<string>('all');
  filterPriority = signal<string>('all');
  searchQuery = signal<string>('');

  // Localization / Aria text labels
  aria = {
    appTitle: 'Support Ticket',
    createTicketBtn: 'New Ticket',
    openFiltersBtn: 'Open Filter Panel',
    searchPlaceholder: 'Search Support Tickets...',
    chatInputPlaceholder: 'Type a message...'
  };

  // Computed signal for filtered tickets to support full local search and filtering!
  filteredTickets = computed<Ticket[]>(() => {
    const list = this.ticketManager.tickets();
    const type = this.filterType().toLowerCase();
    const status = this.filterStatus().toLowerCase();
    const priority = this.filterPriority().toLowerCase();
    const query = this.searchQuery().toLowerCase().trim();

    return list.filter((t: Ticket) => {
      const matchesType = type === 'all' || t.type.toLowerCase() === type;
      const matchesStatus = status === 'all' || t.status.codeValue.toLowerCase() === status;
      const matchesPriority = priority === 'all' || t.priority.codeValue.toLowerCase() === priority;

      const searchStr = `${t.ticketNumber} ${t.typeSummary} ${t.application?.applicationName || ''}`.toLowerCase();
      const matchesQuery = !query || searchStr.includes(query);

      return matchesType && matchesStatus && matchesPriority && matchesQuery;
    });
  });

  // Action methods
  selectTicket(id: string): void {
    this.ticketManager.selectedTicketId.set(id);
  }

  clearFilters(): void {
    this.filterType.set('all');
    this.filterStatus.set('all');
    this.filterPriority.set('all');
    this.searchQuery.set('');
  }
}


