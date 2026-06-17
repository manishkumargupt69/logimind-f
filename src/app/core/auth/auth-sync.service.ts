import { Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { Router } from '@angular/router';
import { isPlatformBrowser } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { CoreAuthService } from './auth.service';
import { AuthSyncEvent, AuthTokens, LoginInfo } from './auth.models';
import { filter, take } from 'rxjs/operators';
import { NavigationEnd } from '@angular/router';

const CHANNEL_NAME = 'tms.auth.sync.v1';
const IDLE_HEARTBEAT_KEY = 'tms.auth.idle.heartbeat';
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
  private warned = new Set<string>();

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

    if (!window.isSecureContext) {
      this.warnOnce(
        'secure-context',
        'Auth sync: window.isSecureContext=false. Some browsers restrict BroadcastChannel on non-HTTPS origins; storage-event fallback requires same-origin tabs.'
      );
    }

    this.auth.hydrateFromStorage();
    this.setupBroadcastChannel();
    if (!this.channel) {
      this.warnOnce(
        'no-broadcastchannel',
        'Auth sync: BroadcastChannel is unavailable/blocked in this browser/context, so multi-tab auth sync is disabled.'
      );
    }
    this.configuredIdleTimeoutMs = options?.idleTimeoutMs ?? DEFAULT_IDLE_TIMEOUT_MS;
    this.setupIdleSync(this.configuredIdleTimeoutMs);

    // Wait for the first real navigation; during bootstrap `router.url` can be `/` briefly even on deep links.
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        take(1)
      )
      .subscribe(() => this.ensureRouteForCurrentAuthState());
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
    try {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.onChannelMessage = (ev: MessageEvent<unknown>) => this.handleIncoming(ev.data);
      this.channel.addEventListener('message', this.onChannelMessage);
    } catch (err) {
      this.channel = null;
      this.onChannelMessage = null;
      this.warnOnce(
        'broadcastchannel-failed',
        `Auth sync: BroadcastChannel init failed; multi-tab auth sync is disabled. (${String(
          (err as Error | undefined)?.message ?? err
        )})`
      );
    }
  }

  private warnOnce(key: string, message: string): void {
    if (this.warned.has(key)) return;
    this.warned.add(key);
    // eslint-disable-next-line no-console
    console.warn(message);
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
  }

  private handleIncoming(raw: unknown): void {
    if (!raw || typeof raw !== 'object') return;
    const event = raw as Partial<AuthSyncEvent>;
    if (!event.id || !event.type || !event.sourceTabId) return;
    if (event.sourceTabId === this.tabId) return;
    this.lastHandledEventId = event.id;

    const currentUrl = this.router.url || '';
    if (currentUrl.startsWith('/public-form') || window.location.pathname.includes('/public-form')) {
      return;
    }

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
    const url = this.router.url || '/';

    // Authenticated: do NOT force navigation on refresh (preserve deep-links).
    // Only normalize the root path to the default landing page.
    if (this.auth.isAuthenticated() && url === '/') {
      void this.router.navigateByUrl('/dashboards');
      return;
    }

    // Unauthenticated: ensure user lands on login (guards may also do this).
    if (!this.auth.isAuthenticated() && !url.startsWith('/auth') && !url.startsWith('/public-form')) {
      const returnUrl = url;
      void this.router.navigate(['/auth/login'], { queryParams: { returnUrl } });
    }
  }

  ngOnDestroy(): void {
    if (!isPlatformBrowser(this.platformId)) return;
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
