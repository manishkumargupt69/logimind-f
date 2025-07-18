import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class LoaderService {
  private loadingSubject = new BehaviorSubject<boolean>(false);
  loading$ = this.loadingSubject.asObservable();

  show() {
    console.log('Loader show called');
    this.loadingSubject.next(true);
  }

  hide() {
    console.log('Loader hide called');
    this.loadingSubject.next(false);
  }
} 