import { Injectable, NgZone, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { MessageService } from 'primeng/api';
import { Router } from '@angular/router';
import { initializeApp, type FirebaseApp } from 'firebase/app';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type Messaging,
  type MessagePayload,
} from 'firebase/messaging';
import { ApiClientService } from '@/core/api/api-client.service';
import { SessionFacade } from '@/core/session/session.facade';
import { PUSH_NOTIFICATION_ENDPOINTS } from '@/apiEndPoint';
import { FcmConfigService } from './fcm-config.service';
import { FcmForegroundPayload, FcmToastSeverity } from './fcm-config.model';

type Unsubscribe = () => void;

@Injectable({ providedIn: 'root' })
export class FcmMessagingService {
  private readonly configService = inject(FcmConfigService);
  private readonly messageService = inject(MessageService);
  private readonly apiClient = inject(ApiClientService);
  private readonly sessionFacade = inject(SessionFacade);
  private readonly commonFunctionService = inject(CommonFunctionService);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);

  private firebaseApp: FirebaseApp | null = null;
  private messaging: Messaging | null = null;
  private swRegistration: ServiceWorkerRegistration | null = null;
  private initPromise: Promise<void> | null = null;
  private unsubscribeOnMessage: Unsubscribe | null = null;
  private swMessageListenerAdded = false;

  async enableForLoggedInUser(): Promise<void> {
    if (!this.sessionFacade.isAuthenticated()) {
      return;
    }

    this.initPromise ??= this.initInternal();
    return this.initPromise;
  }

  private async initInternal(): Promise<void> {
    const config = await firstValueFrom(this.configService.getConfig());
    if (!config?.enabled) {
      return;
    }

    const supported = await isSupported().catch(() => false);
    if (!supported) {
      console.warn('FCM messaging is not supported in this browser.');
      return;
    }

    const permissionRequested = config.requestPermissionOnLogin ?? true;
    if (permissionRequested) {
      await this.ensureNotificationPermission();
    }

    this.firebaseApp ??= initializeApp(config.firebaseConfig);
    this.swRegistration ??= await navigator.serviceWorker.register('/firebase-messaging-sw.js');
    this.messaging ??= getMessaging(this.firebaseApp);

    await this.ensureToken(config.vapidKey);
    this.listenForegroundMessages();
    this.listenServiceWorkerMessages();
  }

  private async ensureNotificationPermission(): Promise<void> {
    if (Notification.permission === 'granted' || Notification.permission === 'denied') {
      return;
    }

    const askedKey = 'fcm.permissionAsked';
    if (localStorage.getItem(askedKey) === '1') {
      return;
    }

    localStorage.setItem(askedKey, '1');
    await Notification.requestPermission().catch(() => undefined);
  }

  private async ensureToken(vapidKey: string): Promise<void> {
    if (!this.messaging || !this.swRegistration) {
      return;
    }

    const token = await getToken(this.messaging, {
      vapidKey,
      serviceWorkerRegistration: this.swRegistration,
    }).catch((err) => {
      console.warn('FCM token get failed.', err);
      return null;
    });

    if (!token) {
      return;
    }

    const cacheKey = 'fcm.webToken';
    const previousToken = localStorage.getItem(cacheKey);
    if (previousToken === token) {
      return;
    }

    localStorage.setItem(cacheKey, token);
    await this.registerTokenWithBackend(token);
  }

  private async registerTokenWithBackend(token: string): Promise<void> {
    const path = PUSH_NOTIFICATION_ENDPOINTS?.REGISTER_WEB_TOKEN + "/" + this.commonFunctionService.getCurrentUserId();
    if (!path) {
      return;
    }

    try {
      await firstValueFrom(this.apiClient.put(path, { fcmToken: token }));
    } catch (err) {
      localStorage.removeItem('fcm.webToken');
      console.warn('FCM token registration API failed.', err);
    }
  }

  private listenForegroundMessages(): void {
    if (!this.messaging || this.unsubscribeOnMessage) {
      return;
    }

    this.unsubscribeOnMessage = onMessage(this.messaging, (payload: MessagePayload) => {
      this.zone.run(() => this.showToastFromPayload(payload as unknown as FcmForegroundPayload));
    });
  }

  private listenServiceWorkerMessages(): void {
    if (this.swMessageListenerAdded || !('serviceWorker' in navigator)) {
      return;
    }

    this.swMessageListenerAdded = true;
    navigator.serviceWorker.addEventListener('message', (event: MessageEvent) => {
      const data = event?.data as { type?: string; url?: string } | undefined;
      if (data?.type !== 'fcm:navigate' || !data.url) {
        return;
      }

      const url = data.url;
      this.zone.run(() => this.navigateToUrl(url));
    });
  }

  private navigateToUrl(url: string): void {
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

  private showToastFromPayload(payload: FcmForegroundPayload): void {
    const title = (payload?.notification?.title || payload?.data?.title || '').trim();
    const body = (payload?.notification?.body || payload?.data?.body || '').trim();
    const image = payload?.data?.image || payload?.notification?.image;
    const url = payload?.data?.url;
    const severity = this.normalizeSeverity(payload?.data?.severity);

    if (!title && !body) {
      return;
    }

    this.messageService.add({
      severity,
      summary: title || body,
      detail: title ? body : '',
      life: 8000,
      data: {
        image,
        url,
      },
    });
  }

  private normalizeSeverity(value?: string): FcmToastSeverity {
    const normalized = (value || '').trim().toLowerCase();
    switch (normalized) {
      case 'success':
        return 'success';
      case 'warn':
      case 'warning':
        return 'warn';
      case 'error':
      case 'danger':
        return 'error';
      case 'info':
      default:
        return 'info';
    }
  }
}
