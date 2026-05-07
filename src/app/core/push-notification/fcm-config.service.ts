import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, shareReplay } from 'rxjs/operators';
import { FcmConfig } from './fcm-config.model';

@Injectable({ providedIn: 'root' })
export class FcmConfigService {
  private readonly http = inject(HttpClient);

  private readonly config$ = this.http.get<FcmConfig>('config/fcm.json').pipe(
    shareReplay({ bufferSize: 1, refCount: false }),
    catchError((err) => {
      console.warn('FCM config load failed (config/fcm.json).', err);
      return of(null);
    })
  );

  getConfig(): Observable<FcmConfig | null> {
    return this.config$;
  }
}

