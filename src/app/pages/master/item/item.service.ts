import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { Observable } from 'rxjs';
import { ARTICLE_ENDPOINTS, EQUIPMENT_ENDPOINTS, ITEM_ENDPOINTS, OEM_ENDPOINTS, PACKING_MATERIAL_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class ItemService {
  constructor(private http: HttpClient) { }

  // item api 
  getItem(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${ITEM_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteItem(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${ITEM_ENDPOINTS['DELETE']}/${id}`
    );
  }

  updateItem(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${ITEM_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addItem(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${ITEM_ENDPOINTS['ADD']}`, data
    );
  }

  // article api 
  getArticle(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${ARTICLE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteArticle(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${ARTICLE_ENDPOINTS['DELETE']}/${id}`
    );
  }
  updateArticle(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${ARTICLE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addArticle(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${ARTICLE_ENDPOINTS['ADD']}`, data
    );
  }
  // packingMaterial api 
  getPackingMaterial(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${PACKING_MATERIAL_ENDPOINTS['GET_ALL']}`, payload);
  }

  deletePackingMaterial(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${PACKING_MATERIAL_ENDPOINTS['DELETE']}/${id}`
    );
  }

  updatePackingMaterial(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${PACKING_MATERIAL_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addPackingMaterial(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${PACKING_MATERIAL_ENDPOINTS['ADD']}`, data
    );
  }

  // oem api 
  getOem(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${OEM_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteOem(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${OEM_ENDPOINTS['DELETE']}/${id}`
    );
  }

  updateOem(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${OEM_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addOem(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${OEM_ENDPOINTS['ADD']}`, data
    );
  }

  // equipment api 
  getEquipment(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${EQUIPMENT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteEquipment(id: string): Observable<{ status: string; data: any }> {
    return this.http.delete<{ status: string; data: any }>(
      `${environment.baseUrl}${EQUIPMENT_ENDPOINTS['DELETE']}/${id}`
    );
  }

    updateEquipment(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${EQUIPMENT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addEquipment(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${EQUIPMENT_ENDPOINTS['ADD']}`, data
    );
  }
}
