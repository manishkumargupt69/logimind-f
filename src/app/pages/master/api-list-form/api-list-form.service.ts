import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiListService {
  private baseUrl = environment.baseUrl;

  constructor(private http: HttpClient) { }

  /**
   * Get list of API modules
   */
  getModules(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}api-module/search-api-module`, payload);
  }

  /**
   * Get list of APIs
   */
  getApis(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}api-list/search-api-list`, payload);
  }

  /**
   * Get API details by ID
   */
  detailApi(id: string, payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}api-list/detail-api-list/${id}`, payload);
  }

  /**
   * Add new API
   */
  addApi(payload: any): Observable<any> {
    return this.http.post(`${this.baseUrl}api-list/add-api-list`, payload);
  }

  /**
   * Update existing API
   */
  updateApi(id: string, payload: any): Observable<any> {
    return this.http.put(`${this.baseUrl}api-list/update-api-list/${id}`, payload);
  }

  /**
   * Delete API
   */
  deleteApi(id: string): Observable<any> {
    return this.http.delete(`${this.baseUrl}api-list/delete-api-list/${id}`);
  }
}