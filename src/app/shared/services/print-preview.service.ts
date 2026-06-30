import { Injectable, inject } from '@angular/core';
import { ApiClientService } from '@/core/api/api-client.service';
import { UtilityService } from '@/layout/service/utility.service';
import { firstValueFrom, fromEvent } from 'rxjs';
import { take } from 'rxjs/operators';

export interface PrintConfig {
  endPoint: string;
  print?: boolean;
  download?: boolean;
  preview?: boolean;
  payload?: any;
}

@Injectable({
  providedIn: 'root'
})
export class PrintPreviewService {
  private apiClient = inject(ApiClientService);
  private utilityService = inject(UtilityService);
  private currentIframe: HTMLIFrameElement | null = null;

  cleanup(): void {
    if (this.currentIframe) {
      if (document.body.contains(this.currentIframe)) {
        document.body.removeChild(this.currentIframe);
      }
      this.currentIframe = null;
    }
  }

  async execute(config: PrintConfig): Promise<void> {
    this.cleanup();

    const payload = config.payload || { print: true };

    try {
      // Assuming the endpoint returns HTML text
      const response = await firstValueFrom(
        this.apiClient.post<string>(config.endPoint, payload, 'api', { responseType: 'text' } as any)
      );

      // Check if response is actually a JSON error payload
      if (response && response.trim().startsWith('{') && response.trim().endsWith('}')) {
        try {
          const json = JSON.parse(response);
          if (json.status === 'error' || json.error || json.message) {
            this.utilityService.showError(json.message || json.error || 'Failed to generate print/download content');
            return;
          }
        } catch (e) {
          // not a JSON, continue to treat as HTML
        }
      }

      if (config.print) {
        this.printHtml(response);
      }

      if (config.download) {
        this.downloadHtml(response);
      }
    } catch (error: any) {
      console.error('Error fetching print/download content:', error);
      let errorMessage = 'An error occurred while fetching the document.';
      if (error?.error) {
        if (typeof error.error === 'string') {
          try {
            const parsed = JSON.parse(error.error);
            errorMessage = parsed.message || parsed.error || errorMessage;
          } catch (e) {
            errorMessage = error.error;
          }
        } else if (error.error.message) {
          errorMessage = error.error.message;
        }
      } else if (error?.message) {
        errorMessage = error.message;
      }
      this.utilityService.showError(errorMessage);
    }
  }

  private printHtml(htmlContent: string): void {
    this.cleanup();

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    this.currentIframe = iframe;

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(htmlContent);
      doc.close();

      // Wait for resources to load if needed before printing
      iframe.onload = () => {
        const win = iframe.contentWindow;
        if (win) {
          // Must attach the listener BEFORE calling print() since print() blocks execution
          fromEvent(win, 'afterprint').pipe(take(1)).subscribe(() => {
            console.log('Closed');
            this.cleanup();
          });
          
          win.focus();
          win.print();
        }
      };
    } else {
      this.cleanup();
    }
  }

  private downloadHtml(content: string, filename = 'document.html'): void {
    const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }
}
