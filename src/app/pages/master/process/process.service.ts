import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { APPLICATION_ENDPOINTS, BULK_UPLOAD_ENDPOINTS, PROCESS_MASTER_ENDPOINTS, SUB_PROCESS_ENDPOINTS, SUB_PROCESS_FORM_ENDPOINTS, SUPPORT_TICKET_ENDPOINTS, STATUS_MANAGEMENT_ENDPOINTS, DOCTYPE_STATUS_ENDPOINTS, PROBLEM_TYPE_ENDPOINTS, MODULE_ENDPOINTS, SUB_MODULE_ENDPOINTS } from '@/apiEndPoint';


@Injectable({
    providedIn: 'root'
})
export class ProcessService {
    constructor(private http: HttpClient) { }

    // Application Api 
    getApplication(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${APPLICATION_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteApplication(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrls.api}${APPLICATION_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateApplication(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrls.api}${APPLICATION_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addApplication(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${APPLICATION_ENDPOINTS['ADD']}`, data
        );
    }

    // SUb process api 

    getSubProcess(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${SUB_PROCESS_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteSubProcess(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrls.api}${SUB_PROCESS_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateSubProcess(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrls.api}${SUB_PROCESS_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addSubProcess(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${SUB_PROCESS_ENDPOINTS['ADD']}`, data
        );
    }

    // support ticket api

    getSupportTicket(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${SUPPORT_TICKET_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteSupportTicket(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrls.api}${SUPPORT_TICKET_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateSupportTicket(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrls.api}${SUPPORT_TICKET_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addSupportTicket(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${SUPPORT_TICKET_ENDPOINTS['ADD']}`, data
        );
    }

    detailSupportTicket(id: string, payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${SUPPORT_TICKET_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
    }

    // Process form api 
    getProcess(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${PROCESS_MASTER_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteProcess(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrls.api}${PROCESS_MASTER_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateProcess(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrls.api}${PROCESS_MASTER_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addProcess(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${PROCESS_MASTER_ENDPOINTS['ADD']}`, data
        );
    }

    detailProcess(id: string, payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${PROCESS_MASTER_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
    }

    //  sub process form api

    getSubProcessForm(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${SUB_PROCESS_FORM_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteSubProcessForm(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrls.api}${SUB_PROCESS_FORM_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateSubProcessForm(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrls.api}${SUB_PROCESS_FORM_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addSubProcessForm(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${SUB_PROCESS_FORM_ENDPOINTS['ADD']}`, data
        );
    }

    detailSubProcessForm(id: string, payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${SUB_PROCESS_FORM_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
    }

    uploadExcel(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${BULK_UPLOAD_ENDPOINTS['UPLOAD']}`, data
        );
    }

    //  Status Management API
    getStatus(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${STATUS_MANAGEMENT_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteStatus(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrls.api}${STATUS_MANAGEMENT_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateStatus(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrls.api}${STATUS_MANAGEMENT_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addStatus(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${STATUS_MANAGEMENT_ENDPOINTS['ADD']}`, data
        );
    }

    detailStatus(id: string, payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${STATUS_MANAGEMENT_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
    }

    // document status link api 

    getDocStatus(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${DOCTYPE_STATUS_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteDocStatus(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrls.api}${DOCTYPE_STATUS_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateDocStatus(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrls.api}${DOCTYPE_STATUS_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addDocStatus(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${DOCTYPE_STATUS_ENDPOINTS['ADD']}`, data
        );
    }

    detailDocStatus(id: string, payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${DOCTYPE_STATUS_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
    }

    // Problem Type
    getProblemType(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${PROBLEM_TYPE_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteProblemType(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrls.api}${PROBLEM_TYPE_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateProblemType(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrls.api}${PROBLEM_TYPE_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addProblemType(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${PROBLEM_TYPE_ENDPOINTS['ADD']}`, data
        );
    }

    // module api 
    getModule(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${MODULE_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteModule(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrls.api}${MODULE_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateModule(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrls.api}${MODULE_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addModule(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${MODULE_ENDPOINTS['ADD']}`, data
        );
    }

    detailModule(id: string, payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${MODULE_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
    }

    // sub module api 

    getSubModule(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${SUB_MODULE_ENDPOINTS['GET_ALL']}`, payload);
    }

    deleteSubModule(ids: string[]): Observable<{ status: string; data: any }> {
        return this.http.request<{ status: string; data: any }>(
            'delete',
            `${environment.baseUrls.api}${SUB_MODULE_ENDPOINTS['DELETE']}`,
            { body: { ids } }
        );
    }

    updateSubModule(id: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrls.api}${SUB_MODULE_ENDPOINTS['UPDATE']}/${id}`, data
        );
    }

    addSubModule(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${SUB_MODULE_ENDPOINTS['ADD']}`, data
        );
    }

    detailSubModule(id: string, payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${SUB_MODULE_ENDPOINTS['GET_DETAIL']}/${id}`, payload);
    }


}