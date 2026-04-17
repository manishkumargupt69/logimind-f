import { Injectable, inject } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { catchError, delay, map } from 'rxjs/operators';
import { ApiClientService } from '@/core/api/api-client.service';
import { API_MODULE_ENDPOINTS, CLIENT_ENDPOINTS } from '@/apiEndPoint';

export interface ApiLogClientOption {
    clientId: number;
    clientName: string;
}

export interface ApiLogApiOption {
    apiId: string;
    apiName: string;
    endpoint: string;
}

export interface ApiLogFilterPayload {
    fromDate: string;
    toDate: string;
    apiId?: string;
    statusCode?: number;
    clientId?: number;
}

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

export interface ApiLogTableItem {
    timestamp: string;
    clientId: number;
    clientName: string;
    apiId: string;
    apiName: string;
    endpoint: string;
    method: string;
    status: number;
    responseTime: number;
    payloadSize: number;
    ip: string;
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
    logs: ApiLogTableItem[];
}

@Injectable({
    providedIn: 'root'
})
export class ApiLogService {
    private readonly apiClient = inject(ApiClientService);

    private readonly clientSearchPayload = {
        sortBy: 'createdAt',
        sortOrder: 'desc',
        include: {
            state: {
                select: {
                    name: true
                }
            },
            city: {
                select: {
                    name: true
                }
            },
            apiAssignments: {
                include: {
                    api: true
                }
            }
        }
    };

    private readonly apiModuleSearchPayload = {
        sortBy: 'createdAt',
        sortOrder: 'desc',
        include: {
            apis: {
                include: {
                    assignments: {
                        include: {
                            configs: true,
                            schedules: true
                        }
                    }
                }
            }
        }
    };

    private readonly clients: ApiLogClientOption[] = [
        { clientId: 1001, clientName: 'Acme Retail' },
        { clientId: 1002, clientName: 'BlueWave Logistics' },
        { clientId: 1003, clientName: 'Nimbus Health' },
        { clientId: 1004, clientName: 'Orbit Commerce' }
    ];

    private readonly apiOptions: ApiLogApiOption[] = [
        { apiId: 'orders-api', apiName: 'Orders API', endpoint: '/v1/orders' },
        { apiId: 'shipments-api', apiName: 'Shipments API', endpoint: '/v1/shipments' },
        { apiId: 'invoices-api', apiName: 'Invoices API', endpoint: '/v1/invoices' },
        { apiId: 'tracking-api', apiName: 'Tracking API', endpoint: '/v1/tracking' }
    ];

    private readonly logs: ApiLogTableItem[] = [
        {
            timestamp: '2026-04-17T10:15:00.000Z',
            clientId: 1001,
            clientName: 'Acme Retail',
            apiId: 'orders-api',
            apiName: 'Orders API',
            endpoint: '/v1/orders',
            method: 'POST',
            status: 200,
            responseTime: 180,
            payloadSize: 124,
            ip: '10.1.10.21'
        },
        {
            timestamp: '2026-04-17T10:40:00.000Z',
            clientId: 1002,
            clientName: 'BlueWave Logistics',
            apiId: 'shipments-api',
            apiName: 'Shipments API',
            endpoint: '/v1/shipments',
            method: 'GET',
            status: 200,
            responseTime: 145,
            payloadSize: 96,
            ip: '10.2.10.22'
        },
        {
            timestamp: '2026-04-17T11:05:00.000Z',
            clientId: 1003,
            clientName: 'Nimbus Health',
            apiId: 'invoices-api',
            apiName: 'Invoices API',
            endpoint: '/v1/invoices',
            method: 'GET',
            status: 404,
            responseTime: 210,
            payloadSize: 88,
            ip: '10.3.10.23'
        },
        {
            timestamp: '2026-04-17T11:20:00.000Z',
            clientId: 1004,
            clientName: 'Orbit Commerce',
            apiId: 'tracking-api',
            apiName: 'Tracking API',
            endpoint: '/v1/tracking',
            method: 'GET',
            status: 200,
            responseTime: 132,
            payloadSize: 64,
            ip: '10.4.10.24'
        },
        {
            timestamp: '2026-04-16T09:10:00.000Z',
            clientId: 1001,
            clientName: 'Acme Retail',
            apiId: 'orders-api',
            apiName: 'Orders API',
            endpoint: '/v1/orders',
            method: 'PUT',
            status: 201,
            responseTime: 265,
            payloadSize: 142,
            ip: '10.1.11.25'
        },
        {
            timestamp: '2026-04-16T09:35:00.000Z',
            clientId: 1002,
            clientName: 'BlueWave Logistics',
            apiId: 'tracking-api',
            apiName: 'Tracking API',
            endpoint: '/v1/tracking',
            method: 'GET',
            status: 429,
            responseTime: 390,
            payloadSize: 58,
            ip: '10.2.11.26'
        },
        {
            timestamp: '2026-04-16T10:05:00.000Z',
            clientId: 1003,
            clientName: 'Nimbus Health',
            apiId: 'shipments-api',
            apiName: 'Shipments API',
            endpoint: '/v1/shipments',
            method: 'POST',
            status: 200,
            responseTime: 175,
            payloadSize: 112,
            ip: '10.3.11.27'
        },
        {
            timestamp: '2026-04-16T10:45:00.000Z',
            clientId: 1004,
            clientName: 'Orbit Commerce',
            apiId: 'orders-api',
            apiName: 'Orders API',
            endpoint: '/v1/orders',
            method: 'DELETE',
            status: 500,
            responseTime: 480,
            payloadSize: 76,
            ip: '10.4.11.28'
        },
        {
            timestamp: '2026-04-15T08:55:00.000Z',
            clientId: 1001,
            clientName: 'Acme Retail',
            apiId: 'tracking-api',
            apiName: 'Tracking API',
            endpoint: '/v1/tracking',
            method: 'GET',
            status: 200,
            responseTime: 118,
            payloadSize: 52,
            ip: '10.1.12.29'
        },
        {
            timestamp: '2026-04-15T09:25:00.000Z',
            clientId: 1002,
            clientName: 'BlueWave Logistics',
            apiId: 'invoices-api',
            apiName: 'Invoices API',
            endpoint: '/v1/invoices',
            method: 'GET',
            status: 200,
            responseTime: 168,
            payloadSize: 101,
            ip: '10.2.12.30'
        },
        {
            timestamp: '2026-04-15T10:15:00.000Z',
            clientId: 1003,
            clientName: 'Nimbus Health',
            apiId: 'orders-api',
            apiName: 'Orders API',
            endpoint: '/v1/orders',
            method: 'POST',
            status: 201,
            responseTime: 222,
            payloadSize: 154,
            ip: '10.3.12.31'
        },
        {
            timestamp: '2026-04-15T11:00:00.000Z',
            clientId: 1004,
            clientName: 'Orbit Commerce',
            apiId: 'shipments-api',
            apiName: 'Shipments API',
            endpoint: '/v1/shipments',
            method: 'PUT',
            status: 200,
            responseTime: 194,
            payloadSize: 126,
            ip: '10.4.12.32'
        },
        {
            timestamp: '2026-04-14T09:05:00.000Z',
            clientId: 1001,
            clientName: 'Acme Retail',
            apiId: 'invoices-api',
            apiName: 'Invoices API',
            endpoint: '/v1/invoices',
            method: 'GET',
            status: 404,
            responseTime: 238,
            payloadSize: 84,
            ip: '10.1.13.33'
        },
        {
            timestamp: '2026-04-14T09:45:00.000Z',
            clientId: 1002,
            clientName: 'BlueWave Logistics',
            apiId: 'orders-api',
            apiName: 'Orders API',
            endpoint: '/v1/orders',
            method: 'POST',
            status: 200,
            responseTime: 156,
            payloadSize: 136,
            ip: '10.2.13.34'
        },
        {
            timestamp: '2026-04-14T10:35:00.000Z',
            clientId: 1003,
            clientName: 'Nimbus Health',
            apiId: 'tracking-api',
            apiName: 'Tracking API',
            endpoint: '/v1/tracking',
            method: 'GET',
            status: 200,
            responseTime: 128,
            payloadSize: 61,
            ip: '10.3.13.35'
        },
        {
            timestamp: '2026-04-14T11:20:00.000Z',
            clientId: 1004,
            clientName: 'Orbit Commerce',
            apiId: 'invoices-api',
            apiName: 'Invoices API',
            endpoint: '/v1/invoices',
            method: 'GET',
            status: 503,
            responseTime: 510,
            payloadSize: 93,
            ip: '10.4.13.36'
        },
        {
            timestamp: '2026-04-13T08:40:00.000Z',
            clientId: 1001,
            clientName: 'Acme Retail',
            apiId: 'shipments-api',
            apiName: 'Shipments API',
            endpoint: '/v1/shipments',
            method: 'GET',
            status: 200,
            responseTime: 149,
            payloadSize: 78,
            ip: '10.1.14.37'
        },
        {
            timestamp: '2026-04-13T09:30:00.000Z',
            clientId: 1002,
            clientName: 'BlueWave Logistics',
            apiId: 'tracking-api',
            apiName: 'Tracking API',
            endpoint: '/v1/tracking',
            method: 'GET',
            status: 200,
            responseTime: 139,
            payloadSize: 66,
            ip: '10.2.14.38'
        },
        {
            timestamp: '2026-04-13T10:10:00.000Z',
            clientId: 1003,
            clientName: 'Nimbus Health',
            apiId: 'orders-api',
            apiName: 'Orders API',
            endpoint: '/v1/orders',
            method: 'PATCH',
            status: 200,
            responseTime: 205,
            payloadSize: 118,
            ip: '10.3.14.39'
        },
        {
            timestamp: '2026-04-13T10:55:00.000Z',
            clientId: 1004,
            clientName: 'Orbit Commerce',
            apiId: 'orders-api',
            apiName: 'Orders API',
            endpoint: '/v1/orders',
            method: 'POST',
            status: 201,
            responseTime: 230,
            payloadSize: 148,
            ip: '10.4.14.40'
        }
    ];

    getClientsList(): Observable<ApiLogClientOption[]> {
        return this.apiClient.post<unknown>(CLIENT_ENDPOINTS.GET_ALL, this.clientSearchPayload).pipe(
            map((response) =>
                this.extractItems<ApiLogClientSearchItem>(response)
                    .map((item) => ({
                        clientId: Number(item.clientId),
                        clientName: item.displayName || item.name || `Client ${item.clientId}`
                    }))
                    .filter((item) => !Number.isNaN(item.clientId) && !!item.clientName)
                    .sort((a, b) => a.clientName.localeCompare(b.clientName))
            ),
            catchError(() => of(this.clients)),
            delay(150)
        );
    }

    getApiOptions(): Observable<ApiLogApiOption[]> {
        return this.apiClient.post<unknown>(API_MODULE_ENDPOINTS.GET_ALL, this.apiModuleSearchPayload).pipe(
            map((response) => {
                const modules = this.extractItems<ApiModuleSearchItem>(response);
                const apiMap = new Map<string, ApiLogApiOption>();

                modules.forEach((moduleItem) => {
                    (moduleItem.apis ?? []).forEach((api) => {
                        if (!api?.id || !api?.apiName) {
                            return;
                        }

                        apiMap.set(api.id, {
                            apiId: api.id,
                            apiName: api.apiName,
                            endpoint: api.path || api.fullUrl || api.apiCode || api.id
                        });
                    });
                });

                return [...apiMap.values()].sort((a, b) => a.apiName.localeCompare(b.apiName));
            }),
            catchError(() => of(this.apiOptions)),
            delay(150)
        );
    }

    getDashboardData(payload: ApiLogFilterPayload): Observable<ApiLogDashboardData> {
        if (payload.fromDate > payload.toDate) {
            return throwError(() => new Error('From date cannot be after To date.'));
        }

        const sourceLogs = this.getLogsForPayload(payload);
        const filteredLogs = sourceLogs.filter((log) => {
            const logDate = log.timestamp.slice(0, 10);
            const matchDate = logDate >= payload.fromDate && logDate <= payload.toDate;
            const matchClient = !payload.clientId || log.clientId === payload.clientId;
            const matchApi = !payload.apiId || log.apiId === payload.apiId;
            const matchStatus = !payload.statusCode || log.status === payload.statusCode;

            return matchDate && matchClient && matchApi && matchStatus;
        });

        const isClientMode = !!payload.clientId;
        const mode: 'GLOBAL' | 'CLIENT' = isClientMode ? 'CLIENT' : 'GLOBAL';
        const totalHits = filteredLogs.length;
        const totalErrors = filteredLogs.filter((item) => item.status >= 400).length;
        const avgResponseTime = totalHits ? Math.round(filteredLogs.reduce((sum, item) => sum + item.responseTime, 0) / totalHits) : 0;
        const totalPayload = totalHits ? (filteredLogs.reduce((sum, item) => sum + item.payloadSize, 0) / 1024).toFixed(2) : '0.00';
        const successRate = totalHits ? (((totalHits - totalErrors) / totalHits) * 100).toFixed(1) : '0.0';
        const selectedClientName = payload.clientId ? this.clients.find((client) => client.clientId === payload.clientId)?.clientName ?? `Client ${payload.clientId}` : 'All Clients';

        return of({
            mode,
            title: isClientMode ? 'Client API Usage' : 'System-wide API Usage',
            subtitle: isClientMode ? `API traffic and response health for ${selectedClientName}.` : 'Aggregated API traffic across all clients.',
            scopeLabel: selectedClientName,
            summaryCards: isClientMode
                ? [
                      { label: 'Total Hits', value: totalHits, helper: `${successRate}% success`, icon: 'pi pi-chart-line', accentClass: 'accent-total' },
                      { label: 'Errors', value: totalErrors, helper: 'Client errors', icon: 'pi pi-exclamation-circle', accentClass: 'accent-error' },
                      { label: 'Avg Response', value: `${avgResponseTime} ms`, helper: 'Client average', icon: 'pi pi-bolt', accentClass: 'accent-response' },
                      { label: 'Data Usage', value: `${totalPayload} MB`, helper: 'Transferred payload', icon: 'pi pi-database', accentClass: 'accent-data' }
                  ]
                : [
                      { label: 'Total API Hits', value: totalHits, helper: 'All clients combined', icon: 'pi pi-chart-bar', accentClass: 'accent-total' },
                      { label: 'Total Errors', value: totalErrors, helper: 'System-wide errors', icon: 'pi pi-times-circle', accentClass: 'accent-error' },
                      { label: 'Avg Response', value: `${avgResponseTime} ms`, helper: 'Across all clients', icon: 'pi pi-bolt', accentClass: 'accent-response' },
                      { label: 'Data Usage', value: `${totalPayload} MB`, helper: 'Transferred payload', icon: 'pi pi-database', accentClass: 'accent-data' }
                  ],
            hitsTrend: this.groupByDate(filteredLogs),
            statusChart: this.groupByStatus(filteredLogs),
            endpointChart: this.groupByEndpoint(filteredLogs),
            topClients: isClientMode ? [] : this.groupByClient(filteredLogs),
            logs: filteredLogs.slice(0, 12)
        }).pipe(delay(350));
    }

    getStatusOptions(): number[] {
        return [200, 201, 400, 401, 404, 429, 500, 503];
    }

    private groupByDate(logs: ApiLogTableItem[]): ApiLogChartItem[] {
        const grouped = new Map<string, number>();

        logs.forEach((item) => {
            const key = item.timestamp.slice(5, 10);
            grouped.set(key, (grouped.get(key) ?? 0) + 1);
        });

        return [...grouped.entries()].map(([label, value]) => ({ label, value }));
    }

    private groupByStatus(logs: ApiLogTableItem[]): ApiLogChartItem[] {
        const grouped = new Map<string, number>();

        logs.forEach((item) => {
            const key = String(item.status);
            grouped.set(key, (grouped.get(key) ?? 0) + 1);
        });

        return [...grouped.entries()].map(([label, value]) => ({ label, value }));
    }

    private groupByEndpoint(logs: ApiLogTableItem[]): ApiLogChartItem[] {
        const grouped = new Map<string, number>();

        logs.forEach((item) => {
            grouped.set(item.endpoint, (grouped.get(item.endpoint) ?? 0) + 1);
        });

        return [...grouped.entries()]
            .map(([label, value]) => ({ label, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5);
    }

    private groupByClient(logs: ApiLogTableItem[]): ApiLogChartItem[] {
        const grouped = new Map<string, number>();

        logs.forEach((item) => {
            grouped.set(item.clientName, (grouped.get(item.clientName) ?? 0) + 1);
        });

        return [...grouped.entries()]
            .map(([label, value]) => ({ label, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5);
    }

    private getLogsForPayload(payload: ApiLogFilterPayload): ApiLogTableItem[] {
        if (!payload.clientId || payload.clientId === 1000) {
            return this.logs;
        }

        const hasClientLogs = this.logs.some((item) => item.clientId === payload.clientId);
        if (hasClientLogs) {
            return this.logs;
        }

        const clientName = this.clients.find((client) => client.clientId === payload.clientId)?.clientName ?? `Client ${payload.clientId}`;
        const templateLogs = this.logs.filter((item) => item.clientId === 1001).slice(0, 8);

        return [
            ...this.logs,
            ...templateLogs.map((item, index) => ({
                ...item,
                clientId: payload.clientId as number,
                clientName,
                ip: `10.${(payload.clientId as number) % 100}.${20 + index}.${30 + index}`
            }))
        ];
    }

    private extractItems<T>(response: unknown): T[] {
        if (Array.isArray(response)) {
            return response as T[];
        }

        if (!response || typeof response !== 'object') {
            return [];
        }

        const responseObject = response as Record<string, unknown>;
        const data = responseObject['data'];

        if (Array.isArray(data)) {
            return data as T[];
        }

        if (data && typeof data === 'object') {
            const dataObject = data as Record<string, unknown>;

            if (Array.isArray(dataObject['records'])) {
                return dataObject['records'] as T[];
            }

            if (Array.isArray(dataObject['rows'])) {
                return dataObject['rows'] as T[];
            }
        }

        if (Array.isArray(responseObject['records'])) {
            return responseObject['records'] as T[];
        }

        if (Array.isArray(responseObject['rows'])) {
            return responseObject['rows'] as T[];
        }

        return [];
    }
}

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
