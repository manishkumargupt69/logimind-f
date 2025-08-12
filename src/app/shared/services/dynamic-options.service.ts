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
  // getDependentOptions(fieldOptions: any, parentValue: any): Observable<any[]> {
  //   if (!fieldOptions || !parentValue) {
  //     return of([]);
  //   }

  //   // Handle dependent dynamic options
  //   if (fieldOptions.type === 'dependent') {
  //     const { endpoint, params = {}, parentField } = fieldOptions;
      
  //     if (!endpoint || !parentField) {
  //       return of([]);
  //     }

  //     const requestParams = {
  //       ...params,
  //     filters:{
  //       [parentField]: parentValue
  //     }  
  //     };
  //     // Use POST if method is specified as POST, otherwise use GET
  //     if (fieldOptions.method === 'POST') {
  //       return this.http.post(`${this.baseUrl}${endpoint}`, requestParams)
  //         .pipe(
  //           map((response: any) => {
  //             const data = response?.data?.data || response?.data || response || [];
  //             return Array.isArray(data) ? data : [];
  //           }),
  //           catchError(error => {
  //             console.error('Error fetching dependent options:', error);
  //             return of([]);
  //           })
  //         );
  //     } else {
  //       return this.http.post(`${this.baseUrl}${endpoint}`, requestParams)
  //         .pipe(
  //           map((response: any) => {
  //             const data = response?.data?.data || response?.data || response || [];
  //             return Array.isArray(data) ? data : [];
  //           }),
  //           catchError(error => {
  //             console.error('Error fetching dependent options:', error);
  //             return of([]);
  //           })
  //         );
  //     }
  //   }

  //   return this.getOptions(fieldOptions);
  // }
// getDependentOptions(fieldOptions: any, parentValue: any): Observable<any[]> {
//   if (!fieldOptions || !parentValue) {
//     return of([]);
//   }

//   if (fieldOptions.type === 'dependent') {
//     const { endpoint, params = {}, parentField, payload } = fieldOptions;

//     if (!endpoint) {
//       return of([]);
//     }

//     // Use payload from fieldOptions if available, else build filters dynamically
//     const requestPayload = payload
//       ? JSON.parse(JSON.stringify(payload)) // deep clone
//       : { filters: { [parentField]: { equals: parentValue } } };  // <-- wrapped equals here

//     // If payload.filters exists and contains the key from parentField, update its value with equals
//     if (requestPayload.filters) {
//       if (parentField in requestPayload.filters) {
//         requestPayload.filters[parentField] = { equals: parentValue };  // <-- wrapped equals here
//       } else {
//         requestPayload.filters = { codeType: { equals: parentValue } };  // <-- wrapped equals here
//       }
//     } else {
//       requestPayload.filters = { codeType: { equals: parentValue } };  // <-- wrapped equals here
//     }

//     if (fieldOptions.method === 'POST') {
//       return this.http.post(`${this.baseUrl}${endpoint}`, requestPayload)
//         .pipe(
//           map((response: any) => {
//             const data = response?.data?.data || response?.data || response || [];
//             return Array.isArray(data) ? data : [];
//           }),
//           catchError(error => {
//             console.error('Error fetching dependent options:', error);
//             return of([]);
//           })
//         );
//     } else {
//       // Assuming GET or fallback POST here, but POST again as in your original code
//       return this.http.post(`${this.baseUrl}${endpoint}`, requestPayload)
//         .pipe(
//           map((response: any) => {
//             const data = response?.data?.data || response?.data || response || [];
//             return Array.isArray(data) ? data : [];
//           }),
//           catchError(error => {
//             console.error('Error fetching dependent options:', error);
//             return of([]);
//           })
//         );
//     }
//   }

//   return this.getOptions(fieldOptions);
// }

// getDependentOptions(fieldOptions: any, parentValue: string, payloadKey: string): Observable<any[]> {
//   if (!fieldOptions || !parentValue) {
//     return of([]);
//   }

//   const { endpoint, payload = {} } = fieldOptions;

//   if (!endpoint) {
//     return of([]);
//   }

//   // Build request payload with correct key
//   const requestPayload = {
//     filters: {
//       [payloadKey]: { equals: parentValue }
//     }
//   };

//   console.log('API endpoint:', endpoint);
//   console.log('Final request payload:', requestPayload);

//   return this.http.post(`${this.baseUrl}${endpoint}`, requestPayload)
//     .pipe(
//       map((response: any) => {
//         const data = response?.data?.data || response?.data || response || [];
//         return Array.isArray(data) ? data : [];
//       }),
//       catchError(error => {
//         console.error('Error fetching dependent options:', error);
//         return of([]);
//       })
//     );
// }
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


} 