import { Injectable } from '@angular/core';

type LabelDictionary = Record<string, unknown> | null;

@Injectable({
  providedIn: 'root'
})
export class UiLabelStoreService {
  private currentUiLabels: LabelDictionary = null;
  private loginUiLabels: LabelDictionary = null;
  private translationCache = new Map<string, string>();

  constructor() {
    this.refreshFromStorage();
  }

  private parseObject(raw: string | null): LabelDictionary {
    if (!raw) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  }

  private resolveFromObject(obj: LabelDictionary, key: string): string | null {
    if (!obj || !key) {
      return null;
    }

    const keys = key.split('.');
    let result: unknown = obj;

    for (const k of keys) {
      if (!result || typeof result !== 'object') {
        return null;
      }
      result = (result as Record<string, unknown>)[k];
      if (result == null) {
        return null;
      }
    }

    return typeof result === 'string' && result ? result : null;
  }

  private clearRuntimeCache(): void {
    this.translationCache.clear();
  }

  refreshFromStorage(): void {
    const currentLabelsRaw = localStorage.getItem('currentUiLabels');
    const loginInfoRaw = localStorage.getItem('loginInfo');

    this.currentUiLabels = this.parseObject(currentLabelsRaw);
    const loginInfo = this.parseObject(loginInfoRaw);
    const loginLabels = loginInfo && typeof loginInfo === 'object'
      ? (loginInfo as Record<string, unknown>)['uiLabels']
      : null;

    this.loginUiLabels = loginLabels && typeof loginLabels === 'object'
      ? (loginLabels as Record<string, unknown>)
      : null;
    this.clearRuntimeCache();
  }

  setCurrentUiLabels(labels: Record<string, unknown> | null | undefined): void {
    this.currentUiLabels = labels && typeof labels === 'object' ? labels : null;
    this.clearRuntimeCache();
  }

  setLoginUiLabels(labels: Record<string, unknown> | null | undefined): void {
    this.loginUiLabels = labels && typeof labels === 'object' ? labels : null;
    this.clearRuntimeCache();
  }

  clear(): void {
    this.currentUiLabels = null;
    this.loginUiLabels = null;
    this.clearRuntimeCache();
  }

  translate(key: string, defaultLabel?: string): string {
    if (!key) {
      return defaultLabel ?? '';
    }

    const cacheKey = `${key}::${defaultLabel ?? ''}`;
    const cachedValue = this.translationCache.get(cacheKey);
    if (cachedValue) {
      return cachedValue;
    }

    const fromCurrent = this.resolveFromObject(this.currentUiLabels, key);
    if (fromCurrent) {
      this.translationCache.set(cacheKey, fromCurrent);
      return fromCurrent;
    }

    const fromLogin = this.resolveFromObject(this.loginUiLabels, key);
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
  }
}
