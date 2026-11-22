import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UtilityService } from '@/layout/service/utility.service';
import { MobileAppService } from '@/pages/mobileApp/mobileApp.service';
import { TranslationService } from '@/core/i18n/translation.service';

export interface ApkOption {
    key: string;
    label: string;
    filename: string;
    path: string;
    expiryMinutes?: number;
}

@Component({
    selector: 'app-apk',
    imports: [CommonModule],
    templateUrl: './apk.component.html',
    styleUrl: './apk.component.scss'
})
export class ApkComponent {
    private readonly utilityService = inject(UtilityService);
    private readonly mobileAppService = inject(MobileAppService);
    private readonly translationService = inject(TranslationService);

    downloadingKey: string | null = null;

    apkOptions: ApkOption[] = [
        { key: 'jivonex', label: 'Jivonex', filename: 'Jivonex.apk', path: 'APK/Jivonex.Apk', expiryMinutes: 120 }
        // { key: 'staging', label: 'Staging', filename: 'staging.apk', path: 'APK/staging.apk', expiryMinutes: 120 },
        // { key: 'production', label: 'Production', filename: 'production.apk', path: 'APK/production.apk', expiryMinutes: 120 }
    ];

    downloadApp(option: ApkOption): void {
        if (this.downloadingKey) return;
        this.downloadingKey = option.key;

        this.mobileAppService.downloadApk(option.path, option.filename, option.expiryMinutes ?? 120).subscribe({
            next: () => {
                const message = this.translationService.translate('info.downloadingApk', `Downloading ${option.label}... Check your downloads folder.`, { app: option.label });
                this.utilityService.showSuccess(message, 'OK');
                this.downloadingKey = null;
            },
            error: (error) => {
                console.error('Failed to download APK:', error);
                const errorMessage = this.translationService.translate('errorMessages.failedToDownloadApk', 'Failed to download APK. Please try again.');
                this.utilityService.showError(errorMessage);
                this.downloadingKey = null;
            }
        });
    }

    isDownloading(key: string): boolean {
        return this.downloadingKey === key;
    }
}
