import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { BAY_TRANSFER_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class HubManagementService {
  constructor(private http: HttpClient) { }

  // bay transfer
  getBaytransfer(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${BAY_TRANSFER_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteBaytransfer(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${BAY_TRANSFER_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }


  addBaytransfer(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${BAY_TRANSFER_ENDPOINTS['ADD']}`, data
    );
  }

  getBaytransferDetail(id: string,payload:any): Observable<{ status: string; data: any }> {
    // Return static data for edit functionality check
    // return new Observable(observer => {
    //   setTimeout(() => {
    //     observer.next({
    //       status: 'success',
    //       data: {
    //         branchId: 'branch123',
    //         branchCode: 'BR001',
    //         locations: [
    //           { row: 'A', column: 1, height: 1, type: 'Regular', volume: 10 },
    //           { row: 'B', column: 2, height: 2, type: 'Short', volume: 5 }
    //         ]
    //       }
    //     });
    //     observer.complete();
    //   }, 500);
    // });
   return this.http.post<{ status: string; data: any }>(
     `${environment.baseUrl}${BAY_TRANSFER_ENDPOINTS['GET_DETAIL']}/${id}`, payload
   );
  }
  updateBaytransfer(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${BAY_TRANSFER_ENDPOINTS['UPDATE']}`, data
    );
  }


  // Add more methods for other hub-related APIs as needed
}
