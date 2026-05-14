import { Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { CoreAuthService } from './auth.service';
import { AuthSyncEvent, AuthTokens, LoginInfo } from './auth.models';

const CHANNEL_NAME = 'tms.auth.sync.v1';
const STORAGE_EVENT_KEY = 'tms.auth.sync.event';
const IDLE_HEARTBEAT_KEY = 'tms.auth.idle.heartbeat';
const LOGIN_INFO_KEY = 'loginInfo';
const DEFAULT_IDLE_TIMEOUT_MS = 30 * 60 * 1000;

function nowEpochMs(): number {
  return Date.now();
}

function randomId(): string {
  // Crypto may be unavailable in older browsers; keep a safe fallback.
  const cryptoObj = globalThis.crypto as Crypto | undefined;
  if (cryptoObj?.randomUUID) return cryptoObj.randomUUID();
  return `${Math.random().toString(16).slice(2)}-${nowEpochMs()}`;
}

@Injectable({ providedIn: 'root' })
export class AuthSyncService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly zone = inject(NgZone);
  private readonly router = inject(Router);
  private readonly auth = inject(CoreAuthService);

  private channel: BroadcastChannel | null = null;
  private readonly tabId = this.resolveTabId();
  private lastHandledEventId: string | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;
  private configuredIdleTimeoutMs = DEFAULT_IDLE_TIMEOUT_MS;
  private started = false;

  private onStorage: ((ev: StorageEvent) => void) | null = null;
  private onChannelMessage: ((ev: MessageEvent<unknown>) => void) | null = null;
  private readonly idleListeners: Array<{
    target: Window | Document;
    type: string;
    listener: EventListenerOrEventListenerObject;
    options?: AddEventListenerOptions | boolean;
  }> = [];

  init(options?: { idleTimeoutMs?: number }): void {
    if (this.started) return;
    this.started = true;
    if (!isPlatformBrowser(this.platformId)) return;

    this.auth.hydrateFromStorage();
    this.setupBroadcastChannel();
    this.setupStorageFallback();
    this.configuredIdleTimeoutMs = options?.idleTimeoutMs ?? DEFAULT_IDLE_TIMEOUT_MS;
    this.setupIdleSync(this.configuredIdleTimeoutMs);

    // If this tab boots already-authenticated (refresh), go to home if we are on login.
    queueMicrotask(() => this.ensureRouteForCurrentAuthState());
  }

  broadcastLogin(loginInfo: LoginInfo): void {
    this.emit<AuthSyncEvent<LoginInfo>>({
      id: randomId(),
      type: 'auth/login',
      atEpochMs: nowEpochMs(),
      sourceTabId: this.tabId,
      payload: loginInfo
    });
  }

  broadcastLogout(): void {
    this.emit<AuthSyncEvent>({
      id: randomId(),
      type: 'auth/logout',
      atEpochMs: nowEpochMs(),
      sourceTabId: this.tabId
    });
  }

  broadcastTokens(tokens: AuthTokens): void {
    this.emit<AuthSyncEvent<AuthTokens>>({
      id: randomId(),
      type: 'auth/tokens',
      atEpochMs: nowEpochMs(),
      sourceTabId: this.tabId,
      payload: tokens
    });
  }

  pingIdle(): void {
    this.emit<AuthSyncEvent>({
      id: randomId(),
      type: 'auth/idle/ping',
      atEpochMs: nowEpochMs(),
      sourceTabId: this.tabId
    });
  }

  private resolveTabId(): string {
    try {
      const existing = sessionStorage.getItem('tms.auth.tabId');
      if (existing) return existing;
      const id = randomId();
      sessionStorage.setItem('tms.auth.tabId', id);
      return id;
    } catch {
      return randomId();
    }
  }

  private setupBroadcastChannel(): void {
    if (!('BroadcastChannel' in globalThis)) return;
    this.channel = new BroadcastChannel(CHANNEL_NAME);
    this.onChannelMessage = (ev: MessageEvent<unknown>) => this.handleIncoming(ev.data);
    this.channel.addEventListener('message', this.onChannelMessage);
  }

  private setupStorageFallback(): void {
    this.onStorage = (ev: StorageEvent) => {
      if (ev.key === STORAGE_EVENT_KEY && ev.newValue) {
        try {
          const data = JSON.parse(ev.newValue) as AuthSyncEvent;
          this.handleIncoming(data);
        } catch {
          // ignore malformed
        }
      }
      if (ev.key === IDLE_HEARTBEAT_KEY && ev.newValue) {
        this.resetIdleTimerFromHeartbeat();
      }

      // If a tab updates loginInfo without emitting our custom event, still sync.
      if (ev.key === LOGIN_INFO_KEY) {
        if (ev.newValue) {
          try {
            const loginInfo = JSON.parse(ev.newValue) as LoginInfo;
            if (loginInfo?.token) {
              this.auth.applyLoginInfo(loginInfo);
              void this.router.navigateByUrl('/dashboards');
            }
          } catch {
            // ignore
          }
        } else {
          this.auth.clearSession();
          void this.router.navigateByUrl('/auth/login');
        }
      }
    };
    window.addEventListener('storage', this.onStorage);
  }

  private emit<T extends AuthSyncEvent>(event: T): void {
    if (!isPlatformBrowser(this.platformId)) return;
    // Prevent local re-processing loops.
    this.lastHandledEventId = event.id;

    try {
      this.channel?.postMessage(event);
    } catch {
      // ignore
    }

    // storage-event fallback (works even without BroadcastChannel)
    try {
      localStorage.setItem(STORAGE_EVENT_KEY, JSON.stringify(event));
      // also touch a separate key for idle heartbeat listeners
      if (event.type === 'auth/idle/ping') {
        localStorage.setItem(IDLE_HEARTBEAT_KEY, String(event.atEpochMs));
      }
    } catch {
      // ignore
    }
  }

  private handleIncoming(raw: unknown): void {
    if (!raw || typeof raw !== 'object') return;
    const event = raw as Partial<AuthSyncEvent>;
    if (!event.id || !event.type || !event.sourceTabId) return;
    if (event.sourceTabId === this.tabId) return;
    if (this.lastHandledEventId === event.id) return;
    this.lastHandledEventId = event.id;

    // Ensure router navigation happens inside Angular.
    this.zone.run(() => {
      switch (event.type) {
        case 'auth/login': {
          const payload = event.payload as LoginInfo | undefined;
          if (payload?.token) {
            this.auth.applyLoginInfo(payload);
            void this.router.navigateByUrl('/dashboards');
          }
          break;
        }
        case 'auth/logout': {
          this.auth.clearSession();
          void this.router.navigateByUrl('/auth/login');
          break;
        }
        case 'auth/tokens': {
          const payload = event.payload as AuthTokens | undefined;
          if (payload?.accessToken) {
            const current = this.auth.loginInfo() ?? {};
            const currentRecord: Record<string, unknown> =
              typeof current === 'object' && current ? (current as Record<string, unknown>) : {};
            this.auth.applyLoginInfo({
              ...currentRecord,
              token: payload.accessToken,
              refreshToken:
                payload.refreshToken ??
                (typeof currentRecord['refreshToken'] === 'string' ? currentRecord['refreshToken'] : undefined),
              expiresAt:
                payload.expiresAtEpochMs ??
                (typeof currentRecord['expiresAt'] === 'number' ? currentRecord['expiresAt'] : undefined)
            });
          }
          break;
        }
        case 'auth/idle/ping': {
          this.resetIdleTimerFromHeartbeat();
          break;
        }
        case 'auth/idle/timeout': {
          this.auth.clearSession();
          void this.router.navigateByUrl('/auth/login');
          break;
        }
        default:
          break;
      }
    });
  }

  private setupIdleSync(idleTimeoutMs: number): void {
    const bump = () => this.bumpIdleHeartbeat();
    this.addIdleListener(window, 'mousemove', bump, { passive: true });
    this.addIdleListener(window, 'keydown', bump);
    this.addIdleListener(window, 'click', bump, { passive: true });
    const onVisibility = () => {
      if (document.visibilityState === 'visible') bump();
    };
    this.addIdleListener(document, 'visibilitychange', onVisibility);

    this.resetIdleTimer(idleTimeoutMs);
    this.bumpIdleHeartbeat();
  }

  private bumpIdleHeartbeat(): void {
    try {
      localStorage.setItem(IDLE_HEARTBEAT_KEY, String(nowEpochMs()));
    } catch {
      // ignore
    }
    this.resetIdleTimerFromHeartbeat();
  }

  private resetIdleTimerFromHeartbeat(): void {
    this.resetIdleTimer(this.configuredIdleTimeoutMs);
  }

  private resetIdleTimer(timeoutMs: number): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      if (!this.auth.isAuthenticated()) return;
      this.emit<AuthSyncEvent>({
        id: randomId(),
        type: 'auth/idle/timeout',
        atEpochMs: nowEpochMs(),
        sourceTabId: this.tabId
      });
    }, timeoutMs);
  }

  private addIdleListener(
    target: Window | Document,
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: AddEventListenerOptions | boolean
  ): void {
    target.addEventListener(type, listener, options);
    this.idleListeners.push({ target, type, listener, options });
  }

  private ensureRouteForCurrentAuthState(): void {
    const url = this.router.url;
    if (this.auth.isAuthenticated() && (url === '/' || url.startsWith('/auth'))) {
      void this.router.navigateByUrl('/dashboards');
    }
    if (!this.auth.isAuthenticated() && !url.startsWith('/auth')) {
      void this.router.navigateByUrl('/auth/login');
    }
  }

  ngOnDestroy(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    if (this.onStorage) {
      window.removeEventListener('storage', this.onStorage);
      this.onStorage = null;
    }
    for (const { target, type, listener, options } of this.idleListeners) {
      target.removeEventListener(type, listener, options);
    }
    this.idleListeners.length = 0;

    if (this.channel) {
      if (this.onChannelMessage) {
        this.channel.removeEventListener('message', this.onChannelMessage);
        this.onChannelMessage = null;
      }
      try {
        this.channel.close();
      } catch {
        // ignore
      }
      this.channel = null;
    }
  }
}
