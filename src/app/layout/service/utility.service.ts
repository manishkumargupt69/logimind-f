import { inject, Injectable } from '@angular/core';
import { MessageService } from 'primeng/api';

type ToastSeverity = 'success' | 'info' | 'warn' | 'error';

@Injectable({
  providedIn: 'root'
})
export class UtilityService {
  private messageService = inject(MessageService);
  private readonly defaultSummary: Record<ToastSeverity, string> = {
    success: 'Success',
    info: 'Info',
    warn: 'Warning',
    error: 'Error'
  };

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

  private showToast(severity: ToastSeverity, message: string, summary?: string): void {
    this.messageService.add({
      severity,
      summary: summary || this.defaultSummary[severity],
      detail: message || (severity === 'success' ? 'Operation successful' : 'Message is not defined'),
      ...(severity === 'success' || severity === 'info' ? { life: 5000 } : { sticky: true })
    });
  }

  private normalizeSeverity(value?: string | null): ToastSeverity | null {
    if (!value) {
      return null;
    }

    switch (value.trim().toLowerCase()) {
      case 'success':
        return 'success';
      case 'info':
        return 'info';
      case 'warn':
      case 'warning':
        return 'warn';
      case 'error':
      case 'danger':
        return 'error';
      default:
        return null;
    }
  }

  private inferSeverity(message: string): ToastSeverity {
    const normalizedMessage = (message || '').trim().toLowerCase();

    if (!normalizedMessage) {
      return 'success';
    }

    const errorPatterns = [
      /\berror\b/,
      /\bfailed\b/,
      /\bfailure\b/,
      /\bunable\b/,
      /\bunauthorized\b/,
      /\bforbidden\b/,
      /\bdenied\b/,
      /\bexception\b/
    ];

    const warnPatterns = [
      /^(please|select|enter|choose|fill|provide|add)\b/,
      /\bat least one\b/,
      /\bexactly one\b/,
      /\brequired\b/,
      /\bmandatory\b/,
      /\binvalid\b/,
      /\bnot allowed\b/,
      /\bcannot\b/,
      /\bcan't\b/,
      /\balready\b/,
      /\bduplicate\b/,
      /\bmissing\b/,
      /\bnot found\b/,
      /\bno valid\b/
    ];

    const infoPatterns = [
      /^no\b.*\bfound\b/,
      /\bno data\b/
    ];

    if (errorPatterns.some(pattern => pattern.test(normalizedMessage))) {
      return 'error';
    }

    if (warnPatterns.some(pattern => pattern.test(normalizedMessage))) {
      return 'warn';
    }

    if (infoPatterns.some(pattern => pattern.test(normalizedMessage))) {
      return 'info';
    }

    return 'success';
  }

  showSuccess(message: string, summary = ''): void {
    const explicitSeverity = this.normalizeSeverity(summary);
    const severity = explicitSeverity || this.inferSeverity(message);
    const resolvedSummary = explicitSeverity ? this.defaultSummary[severity] : summary;
    this.showToast(severity, message, resolvedSummary);
  }

  showInfo(message: string, summary = 'Info'): void {
    this.showToast('info', message, summary);
  }

  showWarn(message: string, summary = 'Warning'): void {
    this.showToast('warn', message, summary);
  }

  showError(message: string, summary = 'Error'): void {
    this.showToast('error', message, summary);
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
