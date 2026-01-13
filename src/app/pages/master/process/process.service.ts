import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { APPLICATION_ENDPOINTS, SUB_PROCESS_ENDPOINTS } from '@/apiEndPoint';


@Injectable({
    providedIn: 'root'
})
export class ProcessService {
    constructor(private http: HttpClient) { }

    // Application Api 
    getApplication(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrl}${APPLICATION_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteApplication(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrl}${APPLICATION_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateApplication(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrl}${APPLICATION_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addApplication(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrl}${APPLICATION_ENDPOINTS['ADD']}`, data
        );
    }

    // SUb process api 

    getSubProcess(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrl}${SUB_PROCESS_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteSubProcess(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrl}${SUB_PROCESS_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateSubProcess(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrl}${SUB_PROCESS_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addSubProcess(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrl}${SUB_PROCESS_ENDPOINTS['ADD']}`, data
        );
    }


}