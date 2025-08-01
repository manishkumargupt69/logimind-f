import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { environment } from 'src/environment/environment';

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

  // Method to handle dependent options (e.g., states based on country)
  getDependentOptions(fieldOptions: any, parentValue: any): Observable<any[]> {
    if (!fieldOptions || !parentValue) {
      return of([]);
    }

    // Handle dependent dynamic options
    if (fieldOptions.type === 'dependent') {
      const { endpoint, params = {}, parentField } = fieldOptions;
      
      if (!endpoint || !parentField) {
        return of([]);
      }

      const requestParams = {
        ...params,
      filters:{
        [parentField]: parentValue
      }  
      };
      // Use POST if method is specified as POST, otherwise use GET
      if (fieldOptions.method === 'POST') {
        return this.http.post(`${this.baseUrl}${endpoint}`, requestParams)
          .pipe(
            map((response: any) => {
              const data = response?.data?.data || response?.data || response || [];
              return Array.isArray(data) ? data : [];
            }),
            catchError(error => {
              console.error('Error fetching dependent options:', error);
              return of([]);
            })
          );
      } else {
        return this.http.post(`${this.baseUrl}${endpoint}`, requestParams)
          .pipe(
            map((response: any) => {
              const data = response?.data?.data || response?.data || response || [];
              return Array.isArray(data) ? data : [];
            }),
            catchError(error => {
              console.error('Error fetching dependent options:', error);
              return of([]);
            })
          );
      }
    }

    return this.getOptions(fieldOptions);
  }
} 