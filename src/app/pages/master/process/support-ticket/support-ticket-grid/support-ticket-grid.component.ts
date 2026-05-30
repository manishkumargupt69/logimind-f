import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal, computed, WritableSignal, Signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { TicketCardComponent } from './ticket-card/ticket-card.component';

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
  tickets: WritableSignal<Ticket[]> = signal<Ticket[]>([
    {
      id: 'tkt-1',
      ticketNumber: 'TKT-1042',
      typeSummary: 'Critical Latency Anomaly in Payment Gateway Pipeline',
      type: 'BUG',
      status: { codeValue: 'InProgress' },
      priority: { codeValue: 'High' },
      severity: { codeValue: 'Critical' },
      application: { applicationName: 'Payment Gateway Pro' },
      typeDetails: `<p>During the transaction flow, API calls targeting the card verification endpoint exhibit intermittent timeouts exceeding 12,000ms. This occurs predominantly under a high concurrency load of ~500 transactions/sec.</p>
                    <p><strong>Impacted Service:</strong> <code>/api/v2/charge</code></p>`,
      RCA: 'TCP Connection Pool exhaustion due to unreleased client handles in the middleware dispatcher service.',
      solutionProvide: 'Scale up connection pool parameters and implement a robust keep-alive socket reuse policy.',
      appEnvironment: { codeValue: 'Production-US' },
      appUrl: 'https://payment-prod.inolab.com/diagnostics',
      createdBy: 'SecOps Team Lead',
      assignedTo: { nameCode: 'Ashish Aggarwal' },
      department: { nameCode: 'Finance Operations' },
      process: { nameCode: 'Payment Integration' },
      subProcess: { nameCode: 'Direct Charge Workflow' },
      attachments: [
        { id: 'att-1', attachmentUrl: 'latency_diagnostics_report.csv', createdByRole: 'SecOps Inspector' }
      ],
      history: [
        { id: 'h-1', changedByName: 'System Monitor', changedAt: '2026-05-30 08:30:00', changes: '{"statusId":{"from":"Assigned","to":"InProgress"}}' }
      ]
    },
    {
      id: 'tkt-2',
      ticketNumber: 'TKT-1043',
      typeSummary: 'Add Interactive Audit Trail Carousel to Master Relocation Portal',
      type: 'ENHANCEMENT',
      status: { codeValue: 'Assigned' },
      priority: { codeValue: 'Medium' },
      severity: { codeValue: 'Medium' },
      application: { applicationName: 'Relocation Hub' },
      typeDetails: `<p>Improve transparency by offering clients an interactive, highly aesthetic graphical carousel depicting audit trail changes. This should integrate seamlessly with PrimeNG theme metrics.</p>`,
      RCA: 'Not applicable (Feature Request)',
      solutionProvide: 'Implement UI carousel using custom Vanilla CSS / PrimeNG carousel layout options.',
      appEnvironment: { codeValue: 'Staging' },
      appUrl: 'https://relo-stage.inolab.com/portal',
      createdBy: 'Product Owner',
      assignedTo: null,
      department: { nameCode: 'Logistics Division' },
      process: { nameCode: 'Customer Portal Admin' },
      subProcess: { nameCode: 'Audit Logging Visuals' },
      attachments: [],
      history: []
    },
    {
      id: 'tkt-3',
      ticketNumber: 'TKT-1044',
      typeSummary: 'Extract Q4 Fleet Manifest Database Statistics for Auditor Compliance',
      type: 'DATA_REQUEST',
      status: { codeValue: 'Draft' },
      priority: { codeValue: 'Low' },
      severity: { codeValue: 'Low' },
      application: { applicationName: 'Fleet Logix' },
      typeDetails: `<p>Extract raw CSV dataset containing all active freight routes, vehicle load parameters, and operator credentials. The auditors require compliance records by end of next quarter.</p>`,
      RCA: 'Routine database query generation for reporting compliance audit.',
      solutionProvide: 'Execute read-only replica warehouse script and verify export size is under 20MB.',
      appEnvironment: { codeValue: 'Sandbox' },
      appUrl: '',
      createdBy: 'Compliance Director',
      assignedTo: { nameCode: 'John Doe' },
      department: { nameCode: 'Internal Auditing' },
      process: { nameCode: 'Route Audits' },
      subProcess: { nameCode: 'CSV manifest generation' },
      attachments: [
        { id: 'att-2', attachmentUrl: 'freight_compliance_v1.xlsx', createdByRole: 'Auditor Assistant' }
      ],
      history: []
    }
  ]);

  selectedTicketId: WritableSignal<string | null> = signal<string | null>('tkt-1');

  selectedTicket: Signal<Ticket | null> = computed<Ticket | null>(() => {
    const list = this.tickets();
    const selectedId = this.selectedTicketId();
    return list.find((t: Ticket) => t.id === selectedId) || null;
  });

  chatMessagesMap: WritableSignal<Record<string, ChatMessage[]>> = signal<Record<string, ChatMessage[]>>({
    'tkt-1': [
      { sender: 'Ashish Aggarwal', changedAt: '2026-05-30 11:45 AM', message: 'I have checked the socket handles, and it is definitely the pool limits. Preparing a hotpatch.' },
      { sender: 'SecOps Team Lead', changedAt: '2026-05-30 11:48 AM', message: 'Perfect. Let us deploy this to Staging-US first, verify under traffic load, and then roll to Production.' }
    ],
    'tkt-2': [],
    'tkt-3': [
      { sender: 'John Doe', changedAt: '2026-05-30 10:15 AM', message: 'Query optimization complete. I am extracting the spreadsheet now.' }
    ]
  });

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
  imports: [CommonModule, ReactiveFormsModule, TicketCardComponent],
  templateUrl: './support-ticket-grid.component.html',
  styleUrl: './support-ticket-grid.component.scss'
})
export class SupportTicketGridComponent {
  // Filters State
  isFilterDropdownOpen = signal<boolean>(false);
  filterType = signal<string>('all');
  filterStatus = signal<string>('all');
  filterPriority = signal<string>('all');
  searchQuery = signal<string>('');

  // UI interaction states
  isAssignDropdownOpen = signal<boolean>(false);
  isStatusDropdownOpen = signal<boolean>(false);
  isFileDragging = signal<boolean>(false);

  // Localization / Aria text labels
  aria = {
    appTitle: 'JIRA Operations Diagnostic Center',
    createTicketBtn: 'New JIRA Ticket',
    openFiltersBtn: 'Open JIRA Filter Panel',
    searchPlaceholder: 'Search JIRA tickets by title, number, or system...',
    chatInputPlaceholder: 'Type a technical update or diagnostic report...'
  };

  // Static options
  assignees = [
    { name: 'Ashish Aggarwal', short: 'Ashish A.', avatar: 'AA', color: 'bg-indigo-500' },
    { name: 'Sourav Sharma', short: 'Sourav S.', avatar: 'SS', color: 'bg-teal-500' },
    { name: 'John Doe', short: 'John D.', avatar: 'JD', color: 'bg-orange-500' }
  ];

  statuses = ['Draft', 'Assigned', 'InProgress', 'Testing', 'Resolved', 'Closed'];

  // Ticket Manager Service instance
  ticketManager = new TicketManagerService();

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
    this.isAssignDropdownOpen.set(false);
    this.isStatusDropdownOpen.set(false);
  }

  openEditDrawer(): void {
    console.log('Open Edit Drawer for:', this.ticketManager.selectedTicketId());
  }

  openCreateDrawer(): void {
    console.log('Open Create Drawer clicked');
  }

  clearFilters(): void {
    this.filterType.set('all');
    this.filterStatus.set('all');
    this.filterPriority.set('all');
    this.searchQuery.set('');
  }

  onFileSelected(event: any): void {
    const files = event.target.files;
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
    this.ticketManager.tickets.update((list: Ticket[]) => list.map((t: Ticket) => {
      if (t.id === selectedId) {
        const newAttachment: TicketAttachment = {
          id: 'att-' + Date.now(),
          attachmentUrl: fileName,
          createdByRole: 'Operator'
        };
        return {
          ...t,
          attachments: [...(t.attachments || []), newAttachment]
        };
      }
      return t;
    }));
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
        repeat: 'Repeat',
      };

      return Object.entries(parsed).map(([key, val]: [string, any]) => {
        const label = labelMap[key] ?? key;
        const from = val?.from !== undefined ? String(val.from) : '';
        const to = val?.to !== undefined ? String(val.to) : String(val);
        return `${label}: Changed from "${from}" to "${to}"`;
      }).join(', ');
    } catch {
      return changesJson || 'Modified properties';
    }
  }
}


