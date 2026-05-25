import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { APPLICATION_ENDPOINTS, BULK_UPLOAD_ENDPOINTS, PROCESS_MASTER_ENDPOINTS, SUB_PROCESS_ENDPOINTS, SUB_PROCESS_FORM_ENDPOINTS, SUPPORT_TICKET_ENDPOINTS, STATUS_MANAGEMENT_ENDPOINTS, DOCTYPE_STATUS_ENDPOINTS, PROBLEM_TYPE_ENDPOINTS, MY_TICKETS_ENDPOINTS } from '@/apiEndPoint';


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

    //  sampleDownload
    sampleDownload(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${BULK_UPLOAD_ENDPOINTS['SAMPLE_FILE']}`, data
        );
    }
    bulkExcelUpload(data: any): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${BULK_UPLOAD_ENDPOINTS['UPLOAD_EXCEL']}`, data
        );
    }
    downloadTempFile(tempId: string): Observable<any> {
        return this.http.get<any>(
            `${environment.baseUrls.api}${BULK_UPLOAD_ENDPOINTS['DOWNLOAD_TEMP']}/${tempId}`
        );
    }
    uploadData(data: any, id: string): Observable<{ status: string; data: any }> {
        return this.http.post<{ status: string; data: any }>(
            `${environment.baseUrls.api}${BULK_UPLOAD_ENDPOINTS['UPLOAD_DATA']}/${id}`, data
        );
    }
    getBulkUpload(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${BULK_UPLOAD_ENDPOINTS['GET_ALL']}`, payload);
    }
    updateTempData(data: any, tempId: string): Observable<{ status: string; data: any }> {
        return this.http.put<{ status: string; data: any }>(
            `${environment.baseUrls.api}${BULK_UPLOAD_ENDPOINTS['UPDATE_TEMP_DATA']}/${tempId}`,
            data
        );
    }

    deleteTempData(tempId: string, data: any): Observable<{ status: string; data: any }> {
        return this.http.delete<{ status: string; data: any }>(
            `${environment.baseUrls.api}${BULK_UPLOAD_ENDPOINTS['DELETE_TEMP_DATA']}/${tempId}`,
            { body: data }
        );
    }

    // SUb process api sampleDownload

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

    // my tickets get 
    getMyTickets(payload: any): Observable<any> {
        return this.http.post(`${environment.baseUrls.api}${MY_TICKETS_ENDPOINTS['GET_ALL']}`, payload);
    }

    getTicketChat(id: string): Observable<{ status: string; data: any }> {
        return this.http.get<{ status: string; data: any }>(
            `${environment.baseUrls.api}${MY_TICKETS_ENDPOINTS['CHAT']}/${id}`
        );
    }
}