import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environment/environment';
import { QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({ providedIn: 'root' })
export class UomService {
  constructor(private http: HttpClient) {}

  getUomOptions(): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${QUICK_CODE_ENDPOINTS.GET_ALL}`,
      {
        filters: { codeType: 'UOM' },
        sortBy: 'codeValue',
        sortOrder: 'asc'
      }
    );
  }
}
