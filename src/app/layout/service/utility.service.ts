import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root'
})
export class UtilityService {
  private snackBar = inject(MatSnackBar);
  constructor() {}

  openSnackBar(message: string, actionBtn = 'Close', actionClass?: string) {
    if (!message) {
      this.showSnackBar('Message is not defined', actionBtn);
    } else {
      this.showSnackBar(message, actionBtn, actionClass);
    }
  }
  
  showSnackBar(msg: string, action?: any, classRequired?: any): void {
    const WAITTIME = 3000; // 5 seconds
    this.snackBar.open(msg, action, {
      duration: WAITTIME,
      panelClass: [classRequired || 'snackbar-light'],
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }
}
