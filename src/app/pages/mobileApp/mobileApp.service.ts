import { Injectable, inject } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiClientService } from '@/core/api/api-client.service';
import { FILE_UPLOAD_ENDPOINTS } from '@/apiEndPoint';

export interface ApkSignedUrlData {
    filePath?: string;
    expiresInMinutes?: number;
    signedUrl: string;
    [key: string]: unknown;
}

export interface ApkSignedUrlResponse {
    status: string;
    message: string;
    data: ApkSignedUrlData;
}

@Injectable({
    providedIn: 'root'
})
export class MobileAppService {
    private readonly apiClient = inject(ApiClientService);

    /**
     * Fetches the signed download URL for an APK file by path
     * @param path File path in storage (e.g. 'APK/Jivonex.Apk')
     * @param expiryMinutes Validity duration in minutes (defaults to 120)
     */
    getApkSignedUrl(path: string, expiryMinutes: number = 120): Observable<ApkSignedUrlResponse> {
        let params = new HttpParams().set('path', path);
        if (expiryMinutes !== undefined && expiryMinutes !== null) {
            params = params.set('expiryMinutes', expiryMinutes.toString());
        }

        return this.apiClient.get<ApkSignedUrlResponse>(FILE_UPLOAD_ENDPOINTS.APK_SIGNED_URL, 'api', {
            params
        });
    }

    /**
     * Fetches the signed URL and triggers an internal browser download of the APK
     * @param path File path in storage (e.g. 'APK/Jivonex.Apk')
     * @param filename Target filename for saving (defaults to filename extracted from path)
     * @param expiryMinutes Validity duration in minutes (defaults to 120)
     */
    downloadApk(path: string, filename?: string, expiryMinutes: number = 120): Observable<string> {
        return this.getApkSignedUrl(path, expiryMinutes).pipe(
            map((res) => {
                const signedUrl = this.extractSignedUrl(res);
                if (!signedUrl) {
                    throw new Error('Failed to retrieve signed URL from server.');
                }

                const resolvedFilename = filename || this.getFilenameFromPath(path) || 'app.apk';
                this.triggerDownload(signedUrl, resolvedFilename);
                return signedUrl;
            })
        );
    }

    /**
     * Extracts signed URL string from various potential response structures
     */
    extractSignedUrl(res: ApkSignedUrlResponse | any): string {
        if (!res) return '';
        if (typeof res === 'string') return res;
        if (res.data) {
            if (typeof res.data === 'string') return res.data;
            if (typeof res.data === 'object') {
                if (res.data.signedUrl) return res.data.signedUrl;
                if (res.data.url) return res.data.url;
                if (res.data.downloadUrl) return res.data.downloadUrl;
            }
        }
        if (res.signedUrl) return res.signedUrl;
        if (res.url) return res.url;
        if (res.downloadUrl) return res.downloadUrl;
        return '';
    }

    /**
     * Extracts file name from a path string
     */
    getFilenameFromPath(path: string): string {
        if (!path) return '';
        const parts = path.split(/[/\\]/);
        return parts[parts.length - 1] || '';
    }

    /**
     * Programmatically clicks an anchor element to download from the signed URL
     */
    triggerDownload(url: string, filename?: string): void {
        if (typeof document === 'undefined') return;
        const anchor = document.createElement('a');
        anchor.href = url;
        if (filename) {
            anchor.download = filename;
        }
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        setTimeout(() => {
            anchor.remove();
        }, 100);
    }
}
