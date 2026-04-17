import { Injectable, inject } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map } from 'rxjs/operators';
import { ApiClientService } from '@/core/api/api-client.service';
import { API_MODULE_ENDPOINTS, CLIENT_ENDPOINTS } from '@/apiEndPoint';

// ─── Filter ──────────────────────────────────────────────────────────────────

export interface ApiLogFilterPayload {
    fromDate: string;
    toDate: string;
    apiId?: string;
    statusCode?: number;
    clientId?: number;
}

// ─── Dropdown Options ─────────────────────────────────────────────────────────

export interface ApiLogClientOption {
    clientId: number;
    clientName: string;
}

export interface ApiLogApiOption {
    apiId: string;
    apiName: string;
    endpoint: string;
}

// ─── Dashboard Response (pre-aggregated from backend) ────────────────────────

export interface ApiLogSummaryCard {
    label: string;
    value: number | string;
    helper: string;
    icon: string;
    accentClass: string;
}

export interface ApiLogChartItem {
    label: string;
    value: number;
}

export interface ApiLogDashboardData {
    mode: 'GLOBAL' | 'CLIENT';
    title: string;
    subtitle: string;
    scopeLabel: string;
    summaryCards: ApiLogSummaryCard[];
    hitsTrend: ApiLogChartItem[];
    statusChart: ApiLogChartItem[];
    endpointChart: ApiLogChartItem[];
    topClients: ApiLogChartItem[];
}

// ─── Mock summary responses ───────────────────────────────────────────────────

const MOCK_GLOBAL_SUMMARY: ApiLogDashboardData = {
    mode: 'GLOBAL',
    title: 'System-wide API Usage',
    subtitle: 'Aggregated API traffic across all clients.',
    scopeLabel: 'All Clients',
    summaryCards: [
        { label: 'Total API Hits', value: 20, helper: 'All clients combined', icon: 'pi pi-chart-bar', accentClass: 'accent-total' },
        { label: 'Total Errors', value: 6, helper: 'System-wide errors', icon: 'pi pi-times-circle', accentClass: 'accent-error' },
        { label: 'Avg Response', value: '217 ms', helper: 'Across all clients', icon: 'pi pi-bolt', accentClass: 'accent-response' },
        { label: 'Data Usage', value: '2.12 MB', helper: 'Transferred payload', icon: 'pi pi-database', accentClass: 'accent-data' }
    ],
    hitsTrend: [
        { label: '04-13', value: 4 },
        { label: '04-14', value: 4 },
        { label: '04-15', value: 4 },
        { label: '04-16', value: 4 },
        { label: '04-17', value: 4 }
    ],
    statusChart: [
        { label: '200', value: 12 },
        { label: '201', value: 3 },
        { label: '404', value: 2 },
        { label: '429', value: 1 },
        { label: '500', value: 1 },
        { label: '503', value: 1 }
    ],
    endpointChart: [
        { label: '/v1/orders', value: 8 },
        { label: '/v1/tracking', value: 5 },
        { label: '/v1/shipments', value: 4 },
        { label: '/v1/invoices', value: 3 }
    ],
    topClients: [
        { label: 'Acme Retail', value: 5 },
        { label: 'BlueWave Logistics', value: 5 },
        { label: 'Nimbus Health', value: 5 },
        { label: 'Orbit Commerce', value: 5 }
    ]
};

const MOCK_CLIENT_SUMMARIES: Record<number, ApiLogDashboardData> = {
    1001: {
        mode: 'CLIENT',
        title: 'Client API Usage',
        subtitle: 'API traffic and response health for Acme Retail.',
        scopeLabel: 'Acme Retail',
        summaryCards: [
            { label: 'Total Hits', value: 5, helper: '80.0% success', icon: 'pi pi-chart-line', accentClass: 'accent-total' },
            { label: 'Errors', value: 1, helper: 'Client errors', icon: 'pi pi-exclamation-circle', accentClass: 'accent-error' },
            { label: 'Avg Response', value: '177 ms', helper: 'Client average', icon: 'pi pi-bolt', accentClass: 'accent-response' },
            { label: 'Data Usage', value: '0.47 MB', helper: 'Transferred payload', icon: 'pi pi-database', accentClass: 'accent-data' }
        ],
        hitsTrend: [
            { label: '04-13', value: 1 },
            { label: '04-14', value: 1 },
            { label: '04-15', value: 1 },
            { label: '04-16', value: 1 },
            { label: '04-17', value: 1 }
        ],
        statusChart: [
            { label: '200', value: 3 },
            { label: '201', value: 1 },
            { label: '404', value: 1 }
        ],
        endpointChart: [
            { label: '/v1/orders', value: 2 },
            { label: '/v1/tracking', value: 1 },
            { label: '/v1/shipments', value: 1 },
            { label: '/v1/invoices', value: 1 }
        ],
        topClients: []
    },
    1002: {
        mode: 'CLIENT',
        title: 'Client API Usage',
        subtitle: 'API traffic and response health for BlueWave Logistics.',
        scopeLabel: 'BlueWave Logistics',
        summaryCards: [
            { label: 'Total Hits', value: 5, helper: '60.0% success', icon: 'pi pi-chart-line', accentClass: 'accent-total' },
            { label: 'Errors', value: 2, helper: 'Client errors', icon: 'pi pi-exclamation-circle', accentClass: 'accent-error' },
            { label: 'Avg Response', value: '199 ms', helper: 'Client average', icon: 'pi pi-bolt', accentClass: 'accent-response' },
            { label: 'Data Usage', value: '0.45 MB', helper: 'Transferred payload', icon: 'pi pi-database', accentClass: 'accent-data' }
        ],
        hitsTrend: [
            { label: '04-13', value: 1 },
            { label: '04-14', value: 1 },
            { label: '04-15', value: 1 },
            { label: '04-16', value: 1 },
            { label: '04-17', value: 1 }
        ],
        statusChart: [
            { label: '200', value: 3 },
            { label: '429', value: 1 },
            { label: '404', value: 1 }
        ],
        endpointChart: [
            { label: '/v1/tracking', value: 2 },
            { label: '/v1/shipments', value: 1 },
            { label: '/v1/invoices', value: 1 },
            { label: '/v1/orders', value: 1 }
        ],
        topClients: []
    },
    1003: {
        mode: 'CLIENT',
        title: 'Client API Usage',
        subtitle: 'API traffic and response health for Nimbus Health.',
        scopeLabel: 'Nimbus Health',
        summaryCards: [
            { label: 'Total Hits', value: 5, helper: '80.0% success', icon: 'pi pi-chart-line', accentClass: 'accent-total' },
            { label: 'Errors', value: 1, helper: 'Client errors', icon: 'pi pi-exclamation-circle', accentClass: 'accent-error' },
            { label: 'Avg Response', value: '188 ms', helper: 'Client average', icon: 'pi pi-bolt', accentClass: 'accent-response' },
            { label: 'Data Usage', value: '0.52 MB', helper: 'Transferred payload', icon: 'pi pi-database', accentClass: 'accent-data' }
        ],
        hitsTrend: [
            { label: '04-13', value: 1 },
            { label: '04-14', value: 1 },
            { label: '04-15', value: 1 },
            { label: '04-16', value: 1 },
            { label: '04-17', value: 1 }
        ],
        statusChart: [
            { label: '200', value: 3 },
            { label: '201', value: 1 },
            { label: '404', value: 1 }
        ],
        endpointChart: [
            { label: '/v1/orders', value: 2 },
            { label: '/v1/shipments', value: 1 },
            { label: '/v1/tracking', value: 1 },
            { label: '/v1/invoices', value: 1 }
        ],
        topClients: []
    },
    1004: {
        mode: 'CLIENT',
        title: 'Client API Usage',
        subtitle: 'API traffic and response health for Orbit Commerce.',
        scopeLabel: 'Orbit Commerce',
        summaryCards: [
            { label: 'Total Hits', value: 5, helper: '40.0% success', icon: 'pi pi-chart-line', accentClass: 'accent-total' },
            { label: 'Errors', value: 3, helper: 'Client errors', icon: 'pi pi-exclamation-circle', accentClass: 'accent-error' },
            { label: 'Avg Response', value: '309 ms', helper: 'Client average', icon: 'pi pi-bolt', accentClass: 'accent-response' },
            { label: 'Data Usage', value: '0.50 MB', helper: 'Transferred payload', icon: 'pi pi-database', accentClass: 'accent-data' }
        ],
        hitsTrend: [
            { label: '04-13', value: 1 },
            { label: '04-14', value: 1 },
            { label: '04-15', value: 1 },
            { label: '04-16', value: 1 },
            { label: '04-17', value: 1 }
        ],
        statusChart: [
            { label: '200', value: 2 },
            { label: '201', value: 1 },
            { label: '500', value: 1 },
            { label: '503', value: 1 }
        ],
        endpointChart: [
            { label: '/v1/orders', value: 2 },
            { label: '/v1/tracking', value: 1 },
            { label: '/v1/shipments', value: 1 },
            { label: '/v1/invoices', value: 1 }
        ],
        topClients: []
    }
};

// ─── Service ──────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class ApiLogService {
    private readonly apiClient = inject(ApiClientService);

    private readonly fallbackClients: ApiLogClientOption[] = [
        { clientId: 1001, clientName: 'Acme Retail' },
        { clientId: 1002, clientName: 'BlueWave Logistics' },
        { clientId: 1003, clientName: 'Nimbus Health' },
        { clientId: 1004, clientName: 'Orbit Commerce' }
    ];

    private readonly fallbackApiOptions: ApiLogApiOption[] = [
        { apiId: 'orders-api', apiName: 'Orders API', endpoint: '/v1/orders' },
        { apiId: 'shipments-api', apiName: 'Shipments API', endpoint: '/v1/shipments' },
        { apiId: 'invoices-api', apiName: 'Invoices API', endpoint: '/v1/invoices' },
        { apiId: 'tracking-api', apiName: 'Tracking API', endpoint: '/v1/tracking' }
    ];

    getClientsList(): Observable<ApiLogClientOption[]> {
        return this.apiClient
            .post<unknown>(CLIENT_ENDPOINTS.GET_ALL, {
                sortBy: 'createdAt',
                sortOrder: 'desc',
                include: { state: { select: { name: true } }, city: { select: { name: true } } }
            })
            .pipe(
                map((response) =>
                    this.extractItems<ApiLogClientSearchItem>(response)
                        .map((item) => ({
                            clientId: Number(item.clientId),
                            clientName: item.displayName || item.name || `Client ${item.clientId}`
                        }))
                        .filter((item) => !Number.isNaN(item.clientId) && !!item.clientName)
                        .sort((a, b) => a.clientName.localeCompare(b.clientName))
                ),
                catchError(() => of(this.fallbackClients)),
                delay(150)
            );
    }

    getApiOptions(): Observable<ApiLogApiOption[]> {
        return this.apiClient
            .post<unknown>(API_MODULE_ENDPOINTS.GET_ALL, {
                sortBy: 'createdAt',
                sortOrder: 'desc',
                include: { apis: { include: { assignments: { include: { configs: true, schedules: true } } } } }
            })
            .pipe(
                map((response) => {
                    const modules = this.extractItems<ApiModuleSearchItem>(response);
                    const apiMap = new Map<string, ApiLogApiOption>();

                    modules.forEach((mod) => {
                        (mod.apis ?? []).forEach((api) => {
                            if (!api?.id || !api?.apiName) return;
                            apiMap.set(api.id, {
                                apiId: api.id,
                                apiName: api.apiName,
                                endpoint: api.path || api.fullUrl || api.apiCode || api.id
                            });
                        });
                    });

                    return [...apiMap.values()].sort((a, b) => a.apiName.localeCompare(b.apiName));
                }),
                catchError(() => of(this.fallbackApiOptions)),
                delay(150)
            );
    }

    getDashboardData(payload: ApiLogFilterPayload): Observable<ApiLogDashboardData> {
        if (payload.fromDate > payload.toDate) {
            return throwError(() => new Error('From date cannot be after To date.'));
        }

        // Replace this block with the real API call:
        // return this.apiClient.post<ApiLogDashboardData>(API_LOG_ENDPOINTS.DASHBOARD_SUMMARY, payload);

        const data = payload.clientId
            ? (MOCK_CLIENT_SUMMARIES[payload.clientId] ?? this.buildGenericClientSummary(payload.clientId))
            : MOCK_GLOBAL_SUMMARY;

        return of(data).pipe(delay(350));
    }

    getStatusOptions(): number[] {
        return [200, 201, 400, 401, 404, 429, 500, 503];
    }

    // ─── Helpers ────────────────────────────────────────────────────────────────

    private buildGenericClientSummary(clientId: number): ApiLogDashboardData {
        return {
            mode: 'CLIENT',
            title: 'Client API Usage',
            subtitle: `API traffic and response health for Client ${clientId}.`,
            scopeLabel: `Client ${clientId}`,
            summaryCards: [
                { label: 'Total Hits', value: 0, helper: '0.0% success', icon: 'pi pi-chart-line', accentClass: 'accent-total' },
                { label: 'Errors', value: 0, helper: 'Client errors', icon: 'pi pi-exclamation-circle', accentClass: 'accent-error' },
                { label: 'Avg Response', value: '0 ms', helper: 'Client average', icon: 'pi pi-bolt', accentClass: 'accent-response' },
                { label: 'Data Usage', value: '0.00 MB', helper: 'Transferred payload', icon: 'pi pi-database', accentClass: 'accent-data' }
            ],
            hitsTrend: [],
            statusChart: [],
            endpointChart: [],
            topClients: []
        };
    }

    private extractItems<T>(response: unknown): T[] {
        if (Array.isArray(response)) return response as T[];
        if (!response || typeof response !== 'object') return [];

        const obj = response as Record<string, unknown>;
        const data = obj['data'];

        if (Array.isArray(data)) return data as T[];

        if (data && typeof data === 'object') {
            const d = data as Record<string, unknown>;
            if (Array.isArray(d['records'])) return d['records'] as T[];
            if (Array.isArray(d['rows'])) return d['rows'] as T[];
        }

        if (Array.isArray(obj['records'])) return obj['records'] as T[];
        if (Array.isArray(obj['rows'])) return obj['rows'] as T[];

        return [];
    }
}

// ─── Internal search item shapes ─────────────────────────────────────────────

interface ApiLogClientSearchItem {
    clientId: number | string;
    name?: string | null;
    displayName?: string | null;
}

interface ApiModuleSearchItem {
    apis?: ApiModuleApiItem[] | null;
}

interface ApiModuleApiItem {
    id: string;
    apiCode?: string | null;
    apiName?: string | null;
    path?: string | null;
    fullUrl?: string | null;
}