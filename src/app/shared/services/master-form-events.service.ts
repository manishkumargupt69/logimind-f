import { Injectable } from '@angular/core';
import { ReplaySubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class MasterFormEventsService {
  formSubmit$ = new ReplaySubject<{ master: string; value: any; id?: string }>(1);
  formCancel$ = new ReplaySubject<{ master: string; value: any }>(1);
  formReset$ = new ReplaySubject<{ master: string }>(1);
}
