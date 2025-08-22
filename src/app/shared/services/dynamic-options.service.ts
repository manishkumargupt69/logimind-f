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

/**
 * NEW METHOD: Handle dependent options with dynamic endpoints
 * This method is separate from the existing getDependentOptions to avoid breaking existing functionality
 */
getDependentOptionsWithDynamicEndpoints(fieldOptions: any, filterValue: string, payloadKey: string, parentFieldValue?: string): Observable<any[]> {
  console.log('getDependentOptionsWithDynamicEndpoints called with:', { filterValue, payloadKey, parentFieldValue, hasDynamicEndpoints: !!fieldOptions.dynamicEndpoints });
  
  if (!fieldOptions || !filterValue) return of([]);

  // Check if this field has dynamic endpoints configuration
  if (fieldOptions.dynamicEndpoints && parentFieldValue) {
    console.log('Using dynamic endpoints for:', parentFieldValue);
    // Validate dynamic endpoints configuration
    if (!this.isValidDynamicEndpointsConfig(fieldOptions.dynamicEndpoints)) {
      console.log('Invalid dynamic endpoints config, falling back to regular method');
      return this.getDependentOptions(fieldOptions, filterValue, payloadKey);
    }
    return this.fetchDynamicEndpointOptions(fieldOptions, filterValue, payloadKey, parentFieldValue);
  }

  // Fall back to regular dependent options logic if no dynamicEndpoints or parentFieldValue
  return this.getDependentOptions(fieldOptions, filterValue, payloadKey);
}

/**
 * Validate the structure of the dynamicEndpoints configuration
 */
private isValidDynamicEndpointsConfig(dynamicEndpoints: any): boolean {
  if (!dynamicEndpoints || typeof dynamicEndpoints !== 'object') {
    return false;
  }

  // Check if at least one configuration has the required properties
  for (const [key, config] of Object.entries(dynamicEndpoints)) {
    if (config && typeof config === 'object' && (config as any).endpoint) {
      return true;
    }
  }

  return false;
}

/**
 * Private method to handle dynamic endpoint selection and API calls
 */
private fetchDynamicEndpointOptions(fieldOptions: any, filterValue: string, payloadKey: string, parentFieldValue: string): Observable<any[]> {
  const { dynamicEndpoints, endpoint: fallbackEndpoint } = fieldOptions;
  
  console.log('fetchDynamicEndpointOptions called with:', { parentFieldValue, dynamicEndpoints: Object.keys(dynamicEndpoints || {}) });



  // Find the matching dynamic endpoint configuration
  // First try exact match
  let dynamicConfig = dynamicEndpoints[parentFieldValue];

      // If no exact match, try to find by looking at the actual values
    if (!dynamicConfig) {
      for (const [key, config] of Object.entries(dynamicEndpoints)) {
        if (key.toLowerCase() === parentFieldValue.toLowerCase()) {
          dynamicConfig = config;
          break;
        }
      }
    }

  if (dynamicConfig && (dynamicConfig as any)?.endpoint) {
    // Use the dynamic endpoint configuration
    // For dependent fields, we need to send the parent field value to filter results
    const requestPayload = {
      filters: {
        [payloadKey]: { equals: filterValue }
      }
    };

    console.log('Sending request to dynamic endpoint:', (dynamicConfig as any).endpoint, 'Payload:', requestPayload, 'filterValue:', filterValue, 'payloadKey:', payloadKey);

    return this.http.post(`${this.baseUrl}${(dynamicConfig as any).endpoint}`, requestPayload).pipe(
      map((res: any) => {
        const data = res?.data?.data || res?.data || res || [];
        return Array.isArray(data) ? data : [];
      }),
      catchError(err => {
        // Fall back to the fallback endpoint if dynamic endpoint fails
        if (fallbackEndpoint) {
          return this.getDependentOptions(fieldOptions, filterValue, payloadKey);
        }
        return of([]);
      })
    );
  }

  // If no dynamic config found, fall back to the fallback endpoint
  if (fallbackEndpoint) {
    return this.getDependentOptions(fieldOptions, filterValue, payloadKey);
  }

  return of([]);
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