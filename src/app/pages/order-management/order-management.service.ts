import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { DEPS_ENDPOINTS } from '@/apiEndPoint';


@Injectable({
  providedIn: 'root'
})
export class OrderManagementService {
  private readonly apiClient = inject(ApiClientService);

  getDeps(payload: any): Observable<any> {
    return this.apiClient.post(DEPS_ENDPOINTS.GET_ALL, payload);
  }

}
