import { inject, Injectable } from '@angular/core';
import { MessageService } from 'primeng/api';

@Injectable({
  providedIn: 'root'
})
export class UtilityService {
  private messageService = inject(MessageService);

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

  showSuccess(message: string, summary = 'Success'): void {
    this.messageService.add({ severity: 'success', summary, detail: message || 'Operation successful', life: 5000 });
  }

  showInfo(message: string, summary = 'Info'): void {
    this.messageService.add({ severity: 'info', summary, detail: message || 'Message is not defined', life: 5000 });
  }

  showWarn(message: string, summary = 'Warning'): void {
    this.messageService.add({ severity: 'warn', summary, detail: message || 'Message is not defined', sticky: true });
  }

  showError(message: string, summary = 'Error'): void {
    this.messageService.add({ severity: 'error', summary, detail: message || 'Message is not defined', sticky: true });
  }

  /** @deprecated Use showSuccess / showInfo / showWarn / showError instead */
  openSnackBar(message: string, _actionBtn = 'Close', actionClass?: string): void {
    const severityMap: Record<string, () => void> = {
      'snackbar-success': () => this.showSuccess(message),
      'snackbar-warn':    () => this.showWarn(message),
      'snackbar-error':   () => this.showError(message),
    };
    const matched = actionClass ? severityMap[actionClass] : null;
    matched ? matched() : this.showInfo(message);
  }
}