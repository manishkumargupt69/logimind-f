import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { ProgressBarModule } from 'primeng/progressbar';
import { SkeletonModule } from 'primeng/skeleton';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import {
  SupportTicketAssigneeWorkload,
  SupportTicketDashboardData,
  SupportTicketDashboardService,
  SupportTicketRecentItem
} from './support-ticket-dashboard.service';

interface DashboardMetricCard {
  label: string;
  value: number | string;
  helper: string;
  icon: string;
  accentClass: string;
}

@Component({
  selector: 'app-support-ticket-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    CardModule,
    ButtonModule,
    ChartModule,
    TableModule,
    TagModule,
    ProgressBarModule,
    SkeletonModule,
    DatePipe,
    TooltipModule
  ],
  templateUrl: './support-ticket-dashboard.component.html',
  styleUrl: './support-ticket-dashboard.component.scss'
})
export class SupportTicketDashboardComponent implements OnInit {
  private readonly dashboardService = inject(SupportTicketDashboardService);
  private readonly router = inject(Router);

  dashboardData: SupportTicketDashboardData | null = null;
  metricCards: DashboardMetricCard[] = [];
  statusChartData: any;
  statusChartOptions: any;
  trendChartData: any;
  trendChartOptions: any;
  priorityChartData: any;
  priorityChartOptions: any;
  isLoading = true;

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading = true;
    this.dashboardService.getDashboardSummary().subscribe((data) => {
      this.dashboardData = data;
      this.metricCards = this.buildMetricCards(data);
      this.initializeCharts(data);
      this.isLoading = false;
    });
  }

  openTicketList(): void {
    this.router.navigate(['/master/process/support-ticket']);
  }

  getPrioritySeverity(priority: string): 'danger' | 'warn' | 'info' | 'success' | 'secondary' | 'contrast' {
    switch (priority) {
      case 'Critical':
        return 'danger';
      case 'High':
        return 'warn';
      case 'Medium':
        return 'info';
      case 'Low':
        return 'success';
      default:
        return 'secondary';
    }
  }

  getStatusSeverity(status: string): 'danger' | 'warn' | 'info' | 'success' | 'secondary' | 'contrast' {
    switch (status) {
      case 'Open':
        return 'warn';
      case 'In Progress':
        return 'info';
      case 'Resolved':
        return 'success';
      case 'Closed':
        return 'secondary';
      default:
        return 'contrast';
    }
  }

  getWorkloadStateClass(item: SupportTicketAssigneeWorkload): string {
    if (item.activeTickets >= 16) {
      return 'overloaded';
    }

    if (item.activeTickets >= 11) {
      return 'balanced';
    }

    return 'light';
  }

  trackTicket(_index: number, item: SupportTicketRecentItem): string {
    return item.ticketNumber;
  }

  trackAssignee(_index: number, item: SupportTicketAssigneeWorkload): string {
    return item.assignee;
  }

  private buildMetricCards(data: SupportTicketDashboardData): DashboardMetricCard[] {
    return [
      {
        label: 'Total Tickets',
        value: data.summary.total,
        helper: `${data.summary.open + data.summary.inProgress} active`,
        icon: 'pi pi-ticket',
        accentClass: 'accent-total'
      },
      {
        label: 'Within SLA',
        value: `${data.summary.withinSlaRate}%`,
        helper: `${data.summary.breached} breached`,
        icon: 'pi pi-shield',
        accentClass: 'accent-sla'
      },
      {
        label: 'Avg Response',
        value: `${data.summary.avgFirstResponseMinutes} min`,
        helper: 'Response time',
        icon: 'pi pi-bolt',
        accentClass: 'accent-response'
      },
      {
        label: 'Avg Resolution',
        value: `${data.summary.avgResolutionHours} hrs`,
        helper: `${data.summary.overdue} overdue`,
        icon: 'pi pi-check-circle',
        accentClass: 'accent-resolution'
      }
    ];
  }

  private initializeCharts(data: SupportTicketDashboardData): void {
    const documentStyle = getComputedStyle(document.documentElement);
    const textColor = documentStyle.getPropertyValue('--text-color');
    const textColorSecondary = documentStyle.getPropertyValue('--text-color-secondary');
    const surfaceBorder = documentStyle.getPropertyValue('--surface-border');

    this.statusChartData = {
      labels: data.statusBreakdown.map((item) => item.label),
      datasets: [
        {
          data: data.statusBreakdown.map((item) => item.count),
          backgroundColor: ['#f97316', '#3b82f6', '#22c55e', '#8b5cf6'],
          hoverBackgroundColor: ['#ea580c', '#2563eb', '#16a34a', '#7c3aed'],
          borderColor: '#ffffff',
          borderWidth: 2
        }
      ]
    };

    this.statusChartOptions = {
      cutout: '68%',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      }
    };

    this.priorityChartData = {
      labels: data.priorityBreakdown.map((item) => item.label),
      datasets: [
        {
          data: data.priorityBreakdown.map((item) => item.count),
          backgroundColor: ['#ef4444', '#f59e0b', '#0ea5e9', '#10b981'],
          borderRadius: 6,
          borderSkipped: false,
          maxBarThickness: 34
        }
      ]
    };

    this.priorityChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        }
      },
      scales: {
        x: {
          ticks: { color: textColorSecondary, font: { size: 10 } },
          grid: { display: false }
        },
        y: {
          ticks: { color: textColorSecondary, font: { size: 10 } },
          grid: { color: surfaceBorder }
        }
      }
    };

    this.trendChartData = {
      labels: data.weeklyTrend.map((item) => item.label),
      datasets: [
        {
          label: 'Created',
          data: data.weeklyTrend.map((item) => item.created),
          backgroundColor: '#06b6d4',
          borderRadius: 8,
          borderSkipped: false
        },
        {
          label: 'Resolved',
          data: data.weeklyTrend.map((item) => item.resolved),
          backgroundColor: '#84cc16',
          borderRadius: 8,
          borderSkipped: false
        }
      ]
    };

    this.trendChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: textColor,
            usePointStyle: true,
            boxWidth: 8,
            padding: 10
          }
        }
      },
      scales: {
        x: {
          ticks: { color: textColorSecondary, font: { size: 10 } },
          grid: { display: false }
        },
        y: {
          ticks: { color: textColorSecondary, font: { size: 10 } },
          grid: { color: surfaceBorder }
        }
      }
    };
  }
}
