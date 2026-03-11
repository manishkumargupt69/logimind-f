import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environment/environment';
import { Observable } from 'rxjs';
import { CITY_ENDPOINTS, COUNTRY_ENDPOINTS, DISTRICT_ENDPOINTS, GPS_ENDPOINTS, POSTALCODE_ENDPOINTS, REGION_ENDPOINTS, STATE_ENDPOINTS, SUB_ZONE_ENDPOINTS, SUBURB_ENDPOINTS, ZONE_ENDPOINTS } from '@/apiEndPoint';


export interface ColumnSettingDto {
  field: string;
  headerName: string;
  hide: boolean;
  filter: boolean;
  sortable: boolean;
  directValue: any;
  order?: number | null;
  width?: number | null;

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
  getRegion(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${REGION_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteRegion(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>('delete', `${environment.baseUrl}${REGION_ENDPOINTS['DELETE']}`, {
      body: { ids }
    });
  }

  updateRegion(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${REGION_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addRegion(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${REGION_ENDPOINTS['ADD']}`, data
    );
  }

  // country api
  getCountry(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${COUNTRY_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteCountry(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${COUNTRY_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateCountry(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${COUNTRY_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addCountry(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${COUNTRY_ENDPOINTS['ADD']}`, data
    );
  }

  // state api
  getStates(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${STATE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteState(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${STATE_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }

  updateState(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${STATE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addState(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${STATE_ENDPOINTS['ADD']}`, data
    );
  }

  // district api
  getDistrict(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${DISTRICT_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteDistrict(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${DISTRICT_ENDPOINTS['DELETE']}`,
      { body: { ids } }
    );
  }


  updateDistrict(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${DISTRICT_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addDistrict(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${DISTRICT_ENDPOINTS['ADD']}`, data
    );
  }

  // city api
  getCity(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${CITY_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteCity(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${CITY_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }


  updateCity(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${CITY_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addCity(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${CITY_ENDPOINTS['ADD']}`, data
    );
  }

  facilityCity(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${CITY_ENDPOINTS['FACILITY']}`, payload);
  }

  // zone api
  getZone(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${ZONE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteZone(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${ZONE_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }


  updateZone(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${ZONE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addZone(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${ZONE_ENDPOINTS['ADD']}`, data
    );
  }

  // sub_zone api
  getSubZone(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SUB_ZONE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteSubZone(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${SUB_ZONE_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }


  updateSubZone(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${SUB_ZONE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addSubZone(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${SUB_ZONE_ENDPOINTS['ADD']}`, data
    );
  }

  // suburb api
  getSuburb(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${SUBURB_ENDPOINTS['GET_ALL']}`, payload);
  }

  deleteSuburb(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${SUBURB_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }


  updateSuburb(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${SUBURB_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addSuburb(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${SUBURB_ENDPOINTS['ADD']}`, data
    );
  }

  // postal code api
  getPostalCode(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${POSTALCODE_ENDPOINTS['GET_ALL']}`, payload);
  }

  deletePostalCode(ids: string[]): Observable<{ status: string; data: any }> {
    return this.http.request<{ status: string; data: any }>(
      'delete',
      `${environment.baseUrl}${POSTALCODE_ENDPOINTS['DELETE']}`,
      {
        body: { ids }
      }
    );
  }


  updatePostalCode(id: string, data: any): Observable<{ status: string; data: any }> {
    return this.http.put<{ status: string; data: any }>(
      `${environment.baseUrl}${POSTALCODE_ENDPOINTS['UPDATE']}/${id}`, data
    );
  }

  addPostalCode(data: any): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}${POSTALCODE_ENDPOINTS['ADD']}`, data
    );
  }



  getAllUserTableSettings(payload: any) {
    return this.http.post<any>(`${environment.baseUrl}tableSetting/search-tableSetting`, payload);
  }

  getEffectiveSettingByTableName(payload: { tableName: string }): Observable<{ status: string; data: any }> {
    return this.http.post<{ status: string; data: any }>(
      `${environment.baseUrl}tableSetting/get-effective-setting`,
      payload
    );
  }


  getAllUsers(limit: number = 1000000): Observable<any> {
    const payload = {
      filters: {},
      select: {
        id: true,
        name: true,
        userId: true,
        role: true
      },
      page: 1,
      limit: limit
    };

    return this.http.post(`${environment.baseUrl}user/search-user`, payload);
  }
  // saveTableSetting(payload: { tableName: string; settings: any[]; targetUserId: string 
  // }): Observable<any> {
  //   return this.http.post(`${environment.baseUrl}tableSetting/save-tableSetting`, payload);
  // }

  saveTableSetting(payload: { tableName: string; settings: any[]; targetUserId?: string }): Observable<any> {
    return this.http.post(`${environment.baseUrl}tableSetting/save-tableSetting`, payload);
  }

  // Gps Api
  getGPS(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${GPS_ENDPOINTS['GPS_DATA']}`, payload);
  }
  
  getGpsPov(payload: any): Observable<any> {
    return this.http.post(`${environment.baseUrl}${GPS_ENDPOINTS['GPS_POV']}`, payload);
  }
}