import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class BranchCommunicationService {
  private branchChangeSubject = new Subject<string>();

  // Observable that components can subscribe to
  branchChange$ = this.branchChangeSubject.asObservable();

  // Method to emit branch changes
  emitBranchChange(branchCode: string) {
    this.branchChangeSubject.next(branchCode);
  }
}
