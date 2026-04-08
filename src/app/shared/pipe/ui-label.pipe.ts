import { Injectable, Pipe, PipeTransform } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
@Pipe({
  name: 'uiLabel',
  standalone: true,
  pure: false
})
export class UiLabelPipe implements PipeTransform {
  private cachedCurrentUiLabelsRaw: string | null = null;
  private cachedCurrentUiLabels: any = null;
  private cachedLoginInfoRaw: string | null = null;
  private cachedLoginUiLabels: any = null;
  private translationCache = new Map<string, string>();

  private resolveFromObject(obj: any, key: string): string | null {
    if (!obj || !key) {
      return null;
    }

    const keys = key.split('.');
    let result = obj;

    for (const k of keys) {
      result = result?.[k];
      if (result == null) {
        return null;
      }
    }

    return typeof result === 'string' && result ? result : null;
  }

  private refreshCachesIfNeeded(): void {
    const currentLabelsRaw = localStorage.getItem('currentUiLabels');
    const loginInfoRaw = localStorage.getItem('loginInfo');

    const isCurrentChanged = currentLabelsRaw !== this.cachedCurrentUiLabelsRaw;
    const isLoginChanged = loginInfoRaw !== this.cachedLoginInfoRaw;

    if (!isCurrentChanged && !isLoginChanged) {
      return;
    }

    this.cachedCurrentUiLabelsRaw = currentLabelsRaw;
    this.cachedLoginInfoRaw = loginInfoRaw;
    this.cachedCurrentUiLabels = null;
    this.cachedLoginUiLabels = null;

    if (currentLabelsRaw) {
      try {
        this.cachedCurrentUiLabels = JSON.parse(currentLabelsRaw);
      } catch {
        this.cachedCurrentUiLabels = null;
      }
    }

    if (loginInfoRaw) {
      try {
        const parsed = JSON.parse(loginInfoRaw);
        this.cachedLoginUiLabels = parsed?.uiLabels ?? null;
      } catch {
        this.cachedLoginUiLabels = null;
      }
    }

    this.translationCache.clear();
  }

  transform(key: string, defaultLabel?: string): string {
    try {
      if (!key) {
        return defaultLabel ?? '';
      }

      this.refreshCachesIfNeeded();

      const cacheKey = `${key}::${defaultLabel ?? ''}`;
      const cachedValue = this.translationCache.get(cacheKey);
      if (cachedValue) {
        return cachedValue;
      }

      const fromCurrent = this.resolveFromObject(this.cachedCurrentUiLabels, key);
      if (fromCurrent) {
        this.translationCache.set(cacheKey, fromCurrent);
        return fromCurrent;
      }

      const fromLogin = this.resolveFromObject(this.cachedLoginUiLabels, key);
      if (fromLogin) {
        this.translationCache.set(cacheKey, fromLogin);
        return fromLogin;
      }

      if (defaultLabel) {
        this.translationCache.set(cacheKey, defaultLabel);
        return defaultLabel;
      }

      const fallback = key.split('.').pop() || key;
      const normalized = fallback.charAt(0).toUpperCase() + fallback.slice(1);
      this.translationCache.set(cacheKey, normalized);
      return normalized;
    } catch (e) {
      console.error('UI Label pipe error:', e);
      return defaultLabel ?? key;
    }
  }
}
