import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ToastModule } from 'primeng/toast';
import { ButtonModule } from 'primeng/button';
import { ToastMessageOptions } from 'primeng/api';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
    selector: 'app-toast',
    standalone: true,
    imports: [CommonModule, ToastModule, ButtonModule, UiLabelPipe],
    template: `
        <p-toast position="top-right" [breakpoints]="{'920px': {width: '100%', right: '0', left: '0'}}">
            <ng-template let-message pTemplate="message">
                <div class="tms-toast">
                    <div class="tms-toast__media" *ngIf="message?.data?.image">
                        <img class="tms-toast__img" [src]="message.data.image" alt="" />
                    </div>
                    <div class="tms-toast__content">
                        <div class="tms-toast__summary">{{ message.summary }}</div>
                        <div class="tms-toast__detail" *ngIf="message.detail">{{ message.detail }}</div>
                        <div class="tms-toast__actions" *ngIf="message?.data?.url">
                            <button
                                type="button"
                                pButton
                                size="small"
                                severity="secondary"
                                (click)="onToastView(message)">
                                {{ 'common.view' | uiLabel: 'View' }}
                            </button>
                        </div>
                    </div>
                </div>
            </ng-template>
        </p-toast>
    `,
    styles: [
        `
            .tms-toast {
                display: flex;
                align-items: flex-start;
                gap: 0.75rem;
                max-width: 24rem;
            }

            .tms-toast__media {
                flex: 0 0 auto;
            }

            .tms-toast__img {
                width: 2.5rem;
                height: 2.5rem;
                border-radius: 0.5rem;
                object-fit: cover;
            }

            .tms-toast__content {
                min-width: 0;
                flex: 1;
            }

            .tms-toast__summary {
                font-weight: 600;
                line-height: 1.2;
                word-break: break-word;
            }

            .tms-toast__detail {
                margin-top: 0.25rem;
                line-height: 1.25;
                word-break: break-word;
            }

            .tms-toast__actions {
                margin-top: 0.5rem;
            }
        `
    ]
})
export class AppToastComponent {
    private router = inject(Router);

    onToastView(message: ToastMessageOptions): void {
        const url = (message as any)?.data?.url as string | undefined;
        const trimmed = (url || '').trim();
        if (!trimmed) {
            return;
        }

        if (/^https?:\/\//i.test(trimmed)) {
            window.open(trimmed, '_blank', 'noopener');
            return;
        }

        void this.router.navigateByUrl(trimmed);
    }
}