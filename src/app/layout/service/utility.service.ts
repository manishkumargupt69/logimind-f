import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root'
})
export class UtilityService {
  private snackBar = inject(MatSnackBar);
  constructor() { }

   private fileId = '1fTccsRfH7jIBRpWIOsr3kgVe_pZNXzsZ';
  
  getApkDownloadUrl(): string {
    return `https://drive.usercontent.google.com/download?id=${this.fileId}&export=download&authuser=0&confirm=t`;
  }

  downloadApkFile(): void {
    const url = this.getApkDownloadUrl();
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'app-release.apk';
    anchor.target = '_blank';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }

  openSnackBar(message: string, actionBtn = 'Close', actionClass?: string) {
    if (!message) {
      this.showSnackBar('Message is not defined', actionBtn);
    } else {
      this.showSnackBar(message, actionBtn, actionClass);
    }
  }

  showSnackBar(msg: string, action?: any, classRequired?: any): void {
    const WAITTIME = 10000;
    this.snackBar.open(msg, action, {
      duration: WAITTIME,
      panelClass: [classRequired || 'snackbar-light'],
      horizontalPosition: 'center',
      verticalPosition: 'top',
    });
  }
}
