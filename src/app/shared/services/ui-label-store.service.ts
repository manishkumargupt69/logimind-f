import { Injectable, inject } from '@angular/core';
import { TranslationService } from '@/core/i18n/translation.service';

type LabelDictionary = Record<string, unknown> | null;

@Injectable({
  providedIn: 'root'
})
export class UiLabelStoreService {
  private currentUiLabels: LabelDictionary = null;
  private loginUiLabels: LabelDictionary = null;
  private translationCache = new Map<string, string>();
  private readonly translationService = inject(TranslationService);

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
    // No localStorage-backed language cache. Runtime values are resolved from TranslationService.
    this.currentUiLabels = null;
    this.loginUiLabels = null;
    this.clearRuntimeCache();
  }

  setCurrentUiLabels(labels: Record<string, unknown> | null | undefined): void {
    this.currentUiLabels = labels && typeof labels === 'object' ? labels : null;
    if (this.currentUiLabels) {
      const currentCode = this.translationService.languageCode();
      void this.translationService.applyBackendLanguage(currentCode, this.currentUiLabels);
    }
    this.clearRuntimeCache();
  }

  setLoginUiLabels(labels: Record<string, unknown> | null | undefined): void {
    this.loginUiLabels = labels && typeof labels === 'object' ? labels : null;
    if (this.loginUiLabels) {
      const currentCode = this.translationService.languageCode();
      void this.translationService.applyBackendLanguage(currentCode, this.loginUiLabels);
    }
    this.clearRuntimeCache();
  }

  clear(): void {
    this.currentUiLabels = null;
    this.loginUiLabels = null;
    this.clearRuntimeCache();
  }

  translate(key: string, defaultLabel?: string): string {
    return this.translationService.translate(key, defaultLabel);
  }
}
