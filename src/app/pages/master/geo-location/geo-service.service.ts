import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';
import { CITY_ENDPOINTS, COUNTRY_ENDPOINTS, DISTRICT_ENDPOINTS, POSTALCODE_ENDPOINTS, REGION_ENDPOINTS, STATE_ENDPOINTS, SUB_ZONE_ENDPOINTS, SUBURB_ENDPOINTS, ZONE_ENDPOINTS } from '@/apiEndPoint';


export interface ColumnSettingDto {
  field: string;
  headerName: string;
  hide: boolean;       
  filter: boolean;
  sortable: boolean;
directValue: boolean | null;
}

export interface TableSettingDto {
  tableName: string;
  userId?: string | null;
  settings: ColumnSettingDto[];
}


@Injectable({
  providedIn: 'root'
})
export class GeoServiceService {
  constructor(private http: HttpClient) { }

  // region api
  getRegions(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${REGION_ENDPOINTS['GET_ALL']}`, payload);
  }

 deleteRegions(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrl}${REGION_ENDPOINTS['DELETE']}`,
    ids
  );
}


  // country api
  getCountry(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${COUNTRY_ENDPOINTS['GET_ALL']}`, payload);
  }

deleteCountry(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrl}${COUNTRY_ENDPOINTS['DELETE']}`,
    ids
  );
}



  // state api
  getStates(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${STATE_ENDPOINTS['GET_ALL']}`, payload);
  }
  getOptions(apiEndPoint:string): Observable<any> {
    return this.http.post<{ status: string; data: any }>(`${environment.baseUrl}${apiEndPoint}`,{});
  }

  deleteState(id: any[]): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${STATE_ENDPOINTS['DELETE']}`,id
    );
  }

  // district api
  getDistrict(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${DISTRICT_ENDPOINTS['GET_ALL']}`, payload);
  }

deleteDistrict(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrl}${DISTRICT_ENDPOINTS['DELETE']}`,
    ids
  );
}


  // city api
  getCity(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${CITY_ENDPOINTS['GET_ALL']}`, payload);
  }

deleteCity(ids: any[]): Observable<{ status: string; data: any }> {
  return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrl}${CITY_ENDPOINTS['DELETE']}`, ids
  );
}

  // zone api
  getZone(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${ZONE_ENDPOINTS['GET_ALL']}`, payload);
  }

 deleteZone(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrl}${ZONE_ENDPOINTS['DELETE']}`,
    ids
  );
}


  // sub_zone api
  getSubZone(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SUB_ZONE_ENDPOINTS['GET_ALL']}`, payload);
  }

 deleteSubZone(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrl}${SUB_ZONE_ENDPOINTS['DELETE']}`,
    ids
  );
}


  // suburb api
  getSuburb(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SUBURB_ENDPOINTS['GET_ALL']}`, payload);
  }
deleteSuburb(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrl}${SUBURB_ENDPOINTS['DELETE']}`,
    ids
  );
}


  // postal code api
  getPostalCode(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${POSTALCODE_ENDPOINTS['GET_ALL']}`, payload);
  }

deletePostalCode(ids: string[]): Observable<{ status: string; data: any }> {
  return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrl}${POSTALCODE_ENDPOINTS['DELETE']}`,
    ids
  );
}





updateState(id: string,data:any): Observable<{ status: string; data: any }> {
  return this.http.put<{ status: string; data: any }>(
    `${environment.baseUrl}${STATE_ENDPOINTS['UPDATE']}/${id}`,data
  );
}

addState(data:any): Observable<{ status: string; data: any }> {
  return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrl}${STATE_ENDPOINTS['ADD']}`,data
  );
}
// table setting
getOrSaveTableSettings(data: TableSettingDto | { tableName: string }): Observable<{ status: string; data: any }> {
  return this.http.post<{ status: string; data: any }>(
    `${environment.baseUrl}tableSetting/search-tableSetting`,
    data
  );
}


}
