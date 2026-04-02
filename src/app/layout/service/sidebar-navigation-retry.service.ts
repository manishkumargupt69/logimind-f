import { inject, Injectable } from '@angular/core';
import { NavigationExtras, Router } from '@angular/router';
import { MessageService } from 'primeng/api';

interface SidebarNavigationRetryOptions {
    label?: string;
    maxAttempts?: number;
}

@Injectable({
    providedIn: 'root'
})
export class SidebarNavigationRetryService {
    private readonly router = inject(Router);
    private readonly messageService = inject(MessageService);

    private readonly defaultMaxAttempts = 10;
    private readonly attemptTimeoutMs = 4000;
    private readonly retryDelayMs = 300;

    private latestRequestId = 0;

    async navigate(commands: readonly unknown[], extras: NavigationExtras = {}, options: SidebarNavigationRetryOptions = {}): Promise<boolean> {
        const requestId = ++this.latestRequestId;
        const maxAttempts = options.maxAttempts ?? this.defaultMaxAttempts;
        let lastError: unknown = null;

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            if (requestId !== this.latestRequestId) {
                return false;
            }

            try {
                const didNavigate = await this.navigateOnce(commands, extras);
                if (didNavigate) {
                    return true;
                }

                lastError = new Error('Navigation returned false.');
            } catch (error) {
                lastError = error;
            }

            if (attempt < maxAttempts) {
                await this.delay(this.retryDelayMs);
            }
        }

        const pageLabel = options.label || 'the selected page';
        this.messageService.add({
            severity: 'error',
            summary: 'Page load failed',
            detail: `Unable to open ${pageLabel} after ${maxAttempts} attempts. Please try again.`
        });

        console.error('Sidebar navigation failed after retries:', {
            commands,
            extras,
            maxAttempts,
            lastError
        });

        return false;
    }

    private navigateOnce(commands: readonly unknown[], extras: NavigationExtras): Promise<boolean> {
        return Promise.race([
            this.router.navigate([...commands], extras),
            new Promise<boolean>((_, reject) => {
                setTimeout(() => reject(new Error(`Navigation timed out after ${this.attemptTimeoutMs}ms.`)), this.attemptTimeoutMs);
            })
        ]);
    }

    private delay(ms: number): Promise<void> {
        return new Promise((resolve) => {
            setTimeout(resolve, ms);
        });
    }
}
