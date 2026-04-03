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
    private readonly retryDelayMs = 2000;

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
        const errorMessage = this.buildErrorMessage(lastError, pageLabel, maxAttempts);
        this.messageService.add({
            severity: 'error',
            summary: errorMessage.summary,
            detail: errorMessage.detail
        });

        console.error('Sidebar navigation failed after retries:', {
            commands,
            extras,
            maxAttempts,
            lastError
        });

        return false;
    }

    private buildErrorMessage(lastError: unknown, pageLabel: string, maxAttempts: number): { summary: string; detail: string } {
        const message = this.getErrorText(lastError);

        if (this.isNotFoundError(message)) {
            return {
                summary: 'Page not found',
                detail: `${pageLabel} could not be opened because the page or route was not found after ${maxAttempts} attempts.`
            };
        }

        if (this.isNetworkError(message)) {
            return {
                summary: 'Network error',
                detail: `${pageLabel} could not be loaded because of a network or lazy-load download issue after ${maxAttempts} attempts. Please check your connection and try again.`
            };
        }

        return {
            summary: 'Page load failed',
            detail: `Unable to open ${pageLabel} after ${maxAttempts} attempts. Please try again.`
        };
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

    private getErrorText(error: unknown): string {
        if (typeof error === 'string') {
            return error.toLowerCase();
        }

        if (error instanceof Error) {
            return error.message.toLowerCase();
        }

        return '';
    }

    private isNetworkError(message: string): boolean {
        const networkIndicators = [
            'loading chunk',
            'failed to fetch dynamically imported module',
            'fetch',
            'networkerror',
            'network error',
            'timeout',
            'err_internet_disconnected',
            'err_network_changed',
            'err_connection_reset',
            'chunkloaderror'
        ];

        return networkIndicators.some((indicator) => message.includes(indicator));
    }

    private isNotFoundError(message: string): boolean {
        const notFoundIndicators = [
            'cannot match any routes',
            'not found',
            '404'
        ];

        return notFoundIndicators.some((indicator) => message.includes(indicator));
    }
}
