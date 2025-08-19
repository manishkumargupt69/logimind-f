import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from 'src/environment/environment';
import { LONGITUDE_LATITUDE_ENDPOINTS } from '@/apiEndPoint';

@Injectable({
  providedIn: 'root'
})
export class DynamicOptionsService {
  private baseUrl = environment.baseUrl;

  constructor(private http: HttpClient) {}

  getOptions(fieldOptions: any): Observable<any[]> {
    if (!fieldOptions) {
      return of([]);
    }

    // Handle static options
    if (fieldOptions.type === 'static') {
      return of(fieldOptions.data || []);
    }

    // Handle dynamic options from API
    if (fieldOptions.type === 'dynamic') {
      return this.fetchDynamicOptions(fieldOptions);
    }

    // Handle legacy options (direct array)
    if (Array.isArray(fieldOptions)) {
      return of(fieldOptions);
    }

    return of([]);
  }

  private fetchDynamicOptions(fieldOptions: any): Observable<any[]> {
    const { endpoint, payload = {} } = fieldOptions;
    
    if (!endpoint) {
      return of([]);
    }

    return this.http.post(`${this.baseUrl}${endpoint}`, payload ? payload : {})
      .pipe(
        map((response: any) => {
          const data = response?.data?.data || response?.data || response || [];
          return Array.isArray(data) ? data : [];
        }),
        catchError(error => {
          console.error('Error fetching dynamic options:', error);
          return of([]);
        })
      );
  }


getDependentOptions(fieldOptions: any, filterValue: string, payloadKey: string): Observable<any[]> {
  if (!fieldOptions || !filterValue) return of([]);

  const { endpoint } = fieldOptions;
  if (!endpoint) return of([]);

  const requestPayload = {
    filters: {
      [payloadKey]: { equals: filterValue }
    }
  };

  console.log('Requesting:', endpoint, 'Payload:', requestPayload);

  return this.http.post(`${this.baseUrl}${endpoint}`, requestPayload).pipe(
    map((res: any) => {
      const data = res?.data?.data || res?.data || res || [];
      return Array.isArray(data) ? data : [];
    }),
    catchError(err => {
      console.error('API Error:', err);
      return of([]);
    })
  );
}


  // Geo location by free-text location name
  getGeoFromLocationName(locationName: string): Observable<any> {
    if (!locationName) {
      return of(null);
    }

    const payload = { address: locationName };

    return this.http
      .post(`${this.baseUrl}${LONGITUDE_LATITUDE_ENDPOINTS.LOCATION}`, payload)
      .pipe(
        map((res: any) => res?.data ),
        catchError(err => {
          return of(null);
        })
      );
  }


} 