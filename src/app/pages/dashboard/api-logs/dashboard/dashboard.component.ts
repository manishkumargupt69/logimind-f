import { CommonModule } from '@angular/common';
import { Component, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { DatePickerModule } from 'primeng/datepicker';
import { DropdownModule } from 'primeng/dropdown';
import { SkeletonModule } from 'primeng/skeleton';
import { AuthService } from '@/pages/auth/auth.service';
import {
    ApiLogApiOption,
    ApiLogClientOption,
    ApiLogDashboardData,
    ApiLogFilterPayload,
    ApiLogService
} from '../api-log.service';

@Component({
    selector: 'app-api-logs-dashboard',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        CardModule,
        ButtonModule,
        ChartModule,
        SkeletonModule,
        DropdownModule,
        DatePickerModule
    ],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.scss',
    encapsulation: ViewEncapsulation.None
})
export class ApiLogsDashboardComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly apiLogService = inject(ApiLogService);
    private readonly authService = inject(AuthService);

    readonly filterForm = this.fb.group({
        fromDate: this.fb.control<Date | null>(this.getDefaultFromDate()),
        toDate: this.fb.control<Date | null>(new Date()),
        apiId: this.fb.control<string | null>(null),
        statusCode: this.fb.control<number | null>(null),
        clientId: this.fb.control<number | null>(null)
    });

    dashboardData: ApiLogDashboardData | null = null;
    isLoading = true;
    showFilters = false;
    isSuperAdmin = false;
    currentClientId: number | null = null;

    clientOptions: ApiLogClientOption[] = [];
    apiOptions: ApiLogApiOption[] = [];
    statusOptions: { label: string; value: number }[] = [];

    hitsTrendData: any;
    hitsTrendOptions: any;
    statusChartData: any;
    statusChartOptions: any;
    endpointChartData: any;
    endpointChartOptions: any;
    topClientChartData: any;
    topClientChartOptions: any;

    ngOnInit(): void {
        this.resolveUserMode();
        this.loadStaticOptions();
        this.loadFilterOptions();
        this.loadDashboard();
    }

    loadDashboard(): void {
        this.isLoading = true;

        this.apiLogService.getDashboardData(this.buildPayload()).subscribe({
            next: (response) => {
                this.dashboardData = response;
                this.initializeCharts(response);
                this.isLoading = false;
            },
            error: () => {
                this.dashboardData = null;
                this.isLoading = false;
            }
        });
    }

    applyFilters(): void {
        this.loadDashboard();
    }

    resetFilters(): void {
        this.filterForm.patchValue({
            fromDate: this.getDefaultFromDate(),
            toDate: new Date(),
            apiId: null,
            statusCode: null,
            clientId: this.isSuperAdmin ? null : this.currentClientId
        });
        this.loadDashboard();
    }

    toggleFilters(): void {
        this.showFilters = !this.showFilters;
    }

    onTopClientSelect(item: { label: string }): void {
        if (!this.isSuperAdmin) return;

        const client = this.clientOptions.find((c) => c.clientName === item.label);
        if (!client) return;

        this.filterForm.patchValue({ clientId: client.clientId });
        this.loadDashboard();
    }

    private resolveUserMode(): void {
        const userData = this.authService.getUserData();
        const clientId = Number(
            userData?.clientId ??
                userData?.tenantId ??
                userData?.vendorId ??
                userData?.companyId ??
                localStorage.getItem('selectCompanyId') ??
                1000
        );

        this.currentClientId = Number.isNaN(clientId) ? 1000 : clientId;
        this.isSuperAdmin = this.currentClientId === 1000;

        if (!this.isSuperAdmin) {
            this.filterForm.patchValue({ clientId: this.currentClientId });
        }
    }

    private loadFilterOptions(): void {
        forkJoin({
            clients: this.apiLogService.getClientsList(),
            apis: this.apiLogService.getApiOptions()
        }).subscribe(({ clients, apis }) => {
            this.clientOptions = clients;
            this.apiOptions = apis;
        });
    }

    private loadStaticOptions(): void {
        this.statusOptions = this.apiLogService.getStatusOptions().map((item) => ({
            label: String(item),
            value: item
        }));
    }

    private buildPayload(): ApiLogFilterPayload {
        const raw = this.filterForm.getRawValue();
        const payload: ApiLogFilterPayload = {
            fromDate: this.formatDate(raw.fromDate ?? this.getDefaultFromDate()),
            toDate: this.formatDate(raw.toDate ?? new Date())
        };

        if (raw.apiId) payload.apiId = raw.apiId;
        if (raw.statusCode) payload.statusCode = raw.statusCode;
        if (raw.clientId) payload.clientId = raw.clientId;

        return payload;
    }

    private initializeCharts(data: ApiLogDashboardData): void {
        const style = getComputedStyle(document.documentElement);
        const textColor = style.getPropertyValue('--text-color');
        const textColorSecondary = style.getPropertyValue('--text-color-secondary');
        const surfaceBorder = style.getPropertyValue('--surface-border');

        const sharedAxisOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { ticks: { color: textColorSecondary }, grid: { display: false } },
                y: { ticks: { color: textColorSecondary }, grid: { color: surfaceBorder } }
            }
        };

        this.hitsTrendData = {
            labels: data.hitsTrend.map((d) => d.label),
            datasets: [{ label: 'Hits', data: data.hitsTrend.map((d) => d.value), backgroundColor: '#2563eb', borderRadius: 8 }]
        };

        this.statusChartData = {
            labels: data.statusChart.map((d) => d.label),
            datasets: [{ data: data.statusChart.map((d) => d.value), backgroundColor: ['#16a34a', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2', '#f97316'] }]
        };

        this.endpointChartData = {
            labels: data.endpointChart.map((d) => d.label),
            datasets: [{ label: 'Hits', data: data.endpointChart.map((d) => d.value), backgroundColor: '#0f766e', borderRadius: 8 }]
        };

        this.topClientChartData = {
            labels: data.topClients.map((d) => d.label),
            datasets: [{ label: 'Hits', data: data.topClients.map((d) => d.value), backgroundColor: '#7c3aed', borderRadius: 8 }]
        };

        this.hitsTrendOptions = sharedAxisOptions;
        this.endpointChartOptions = sharedAxisOptions;
        this.topClientChartOptions = sharedAxisOptions;
        this.statusChartOptions = {
            cutout: '65%',
            plugins: {
                legend: { position: 'bottom', labels: { color: textColor, usePointStyle: true } }
            }
        };
    }

    private getDefaultFromDate(): Date {
        const date = new Date();
        date.setDate(date.getDate() - 6);
        return date;
    }

    private formatDate(date: Date): string {
        const y = date.getFullYear();
        const m = `${date.getMonth() + 1}`.padStart(2, '0');
        const d = `${date.getDate()}`.padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
}