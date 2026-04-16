import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';

export interface SupportTicketStatusBreakdown {
  label: string;
  count: number;
  colorToken: string;
}

export interface SupportTicketPriorityBreakdown {
  label: string;
  count: number;
  colorToken: string;
}

export interface SupportTicketAssigneeWorkload {
  assignee: string;
  role: string;
  activeTickets: number;
  resolvedToday: number;
  slaHealth: number;
}

export interface SupportTicketRecentItem {
  ticketNumber: string;
  summary: string;
  module: string;
  priority: string;
  status: string;
  assignee: string;
  updatedAt: string;
}

export interface SupportTicketTrendPoint {
  label: string;
  created: number;
  resolved: number;
}

export interface SupportTicketAgingBucket {
  label: string;
  count: number;
}

export interface SupportTicketDashboardSummary {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  overdue: number;
  unassigned: number;
  breached: number;
  avgFirstResponseMinutes: number;
  avgResolutionHours: number;
  withinSlaRate: number;
}

export interface SupportTicketDashboardData {
  summary: SupportTicketDashboardSummary;
  statusBreakdown: SupportTicketStatusBreakdown[];
  priorityBreakdown: SupportTicketPriorityBreakdown[];
  assigneeWorkload: SupportTicketAssigneeWorkload[];
  recentTickets: SupportTicketRecentItem[];
  weeklyTrend: SupportTicketTrendPoint[];
  agingBuckets: SupportTicketAgingBucket[];
  generatedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class SupportTicketDashboardService {
  getDashboardSummary(): Observable<SupportTicketDashboardData> {
    return of(this.buildMockDashboard()).pipe(delay(250));
  }

  private buildMockDashboard(): SupportTicketDashboardData {
    return {
      summary: {
        total: 248,
        open: 64,
        inProgress: 79,
        resolved: 71,
        closed: 34,
        overdue: 18,
        unassigned: 11,
        breached: 13,
        avgFirstResponseMinutes: 37,
        avgResolutionHours: 11.8,
        withinSlaRate: 92
      },
      statusBreakdown: [
        { label: 'Open', count: 64, colorToken: '--orange-500' },
        { label: 'In Progress', count: 79, colorToken: '--blue-500' },
        { label: 'Resolved', count: 71, colorToken: '--green-500' },
        { label: 'Closed', count: 34, colorToken: '--surface-500' }
      ],
      priorityBreakdown: [
        { label: 'Critical', count: 16, colorToken: '--red-500' },
        { label: 'High', count: 49, colorToken: '--orange-500' },
        { label: 'Medium', count: 118, colorToken: '--blue-500' },
        { label: 'Low', count: 65, colorToken: '--green-500' }
      ],
      assigneeWorkload: [
        { assignee: 'Rahul Sharma', role: 'Developer', activeTickets: 18, resolvedToday: 4, slaHealth: 96 },
        { assignee: 'Priya Nair', role: 'Developer', activeTickets: 14, resolvedToday: 5, slaHealth: 94 },
        { assignee: 'Aman Verma', role: 'Manager', activeTickets: 9, resolvedToday: 2, slaHealth: 91 },
        { assignee: 'Sneha Patel', role: 'Developer', activeTickets: 16, resolvedToday: 3, slaHealth: 89 },
        { assignee: 'Arjun Singh', role: 'Developer', activeTickets: 12, resolvedToday: 4, slaHealth: 93 }
      ],
      recentTickets: [
        {
          ticketNumber: 'TKT-24091',
          summary: 'Invoice posting fails for multi-branch booking approval',
          module: 'Procurement',
          priority: 'Critical',
          status: 'In Progress',
          assignee: 'Rahul Sharma',
          updatedAt: '2026-04-16T10:15:00Z'
        },
        {
          ticketNumber: 'TKT-24088',
          summary: 'Shipment tracking timeline not updating after POD sync',
          module: 'Tracking',
          priority: 'High',
          status: 'Open',
          assignee: 'Unassigned',
          updatedAt: '2026-04-16T09:42:00Z'
        },
        {
          ticketNumber: 'TKT-24084',
          summary: 'Role permission mismatch on support ticket status update',
          module: 'Master Data',
          priority: 'Medium',
          status: 'Resolved',
          assignee: 'Priya Nair',
          updatedAt: '2026-04-16T08:55:00Z'
        },
        {
          ticketNumber: 'TKT-24079',
          summary: 'Booking save latency increases for large attachment payload',
          module: 'Booking',
          priority: 'High',
          status: 'In Progress',
          assignee: 'Sneha Patel',
          updatedAt: '2026-04-15T18:25:00Z'
        },
        {
          ticketNumber: 'TKT-24071',
          summary: 'Ops dashboard not loading route settlement summary',
          module: 'Operations',
          priority: 'Medium',
          status: 'Closed',
          assignee: 'Aman Verma',
          updatedAt: '2026-04-15T16:10:00Z'
        }
      ],
      weeklyTrend: [
        { label: 'Mon', created: 18, resolved: 12 },
        { label: 'Tue', created: 23, resolved: 19 },
        { label: 'Wed', created: 21, resolved: 17 },
        { label: 'Thu', created: 26, resolved: 22 },
        { label: 'Fri', created: 19, resolved: 20 },
        { label: 'Sat', created: 9, resolved: 8 },
        { label: 'Sun', created: 6, resolved: 5 }
      ],
      agingBuckets: [
        { label: '0-1 Day', count: 47 },
        { label: '2-3 Days', count: 39 },
        { label: '4-7 Days', count: 21 },
        { label: '8+ Days', count: 18 }
      ],
      generatedAt: '2026-04-16T11:30:00Z'
    };
  }
}
