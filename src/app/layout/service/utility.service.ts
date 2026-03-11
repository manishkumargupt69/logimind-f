import { inject, Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root'
})
export class UtilityService {
  private snackBar = inject(MatSnackBar);

  constructor() { }

  private apkFiles: Record<string, string> = {
    logimind: '1fTccsRfH7jIBRpWIOsr3kgVe_pZNXzsZ',
    staging: '17XqvRS6r53X9MmOj-s0MsVSFTA9SyFFL',
    production: '1ffj0lTUvUQp05PW5L7GTCsElS_rqwC24'
  };

  getApkDownloadUrl(key: string): string {
    const fileId = this.apkFiles[key];
    return `https://drive.usercontent.google.com/download?id=${fileId}&export=download&authuser=0&confirm=t`;
  }

  downloadApkFile(key: string, filename: string): void {
    const url = this.getApkDownloadUrl(key);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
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