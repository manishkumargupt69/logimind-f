import { Injectable, computed, effect, inject, signal } from '@angular/core';
import {
  DEFAULT_LANGUAGE,
  DEFAULT_LANGUAGE_CODE,
  LanguageDictionary,
  LANGUAGE_ROOT_KEYS
} from './default-language';
import { LanguageStore } from './language.store';
import { IndexedDbLanguageService } from './indexeddb-language.service';
import { deepMergeLanguage } from './deep-merge-language.util';

type TranslationParams = Record<string, string | number | boolean | null | undefined>;

function getValueByPath(obj: Record<string, unknown>, key: string): unknown {
  const segments = key.split('.').filter(Boolean);
  let current: unknown = obj;

  for (const segment of segments) {
    if (!current || typeof current !== 'object') {
      return undefined;
    }
    current = (current as Record<string, unknown>)[segment];
  }

  return current;
}

function interpolate(template: string, params?: TranslationParams): string {
  if (!params) {
    return template;
  }

  return template.replace(/\{([^}]+)\}/g, (_, token: string) => {
    const value = params[token.trim()];
    return value == null ? `{${token}}` : String(value);
  });
}

@Injectable({
  providedIn: 'root'
})
export class TranslationService {
  private readonly languageStore = inject(LanguageStore);
  private readonly indexedDbLanguageService = inject(IndexedDbLanguageService);
  private readonly languageAppliedVersionSignal = signal(0);

  readonly languageCode = computed(() => this.languageStore.languageCodeSignal());
  readonly language = computed(() => this.languageStore.languageSignal());
  readonly languageAppliedVersion = computed(() => this.languageAppliedVersionSignal());

  constructor() {
    effect(() => {
      // Track changes to keep directives and computed subscribers reactive.
      this.languageCode();
      this.language();
    });
  }

  private normalizeLanguageCode(languageCode: string): string {
    return (languageCode || DEFAULT_LANGUAGE_CODE).trim().toLowerCase();
  }

  private buildMenuCacheKey(languageCode: string, roleId?: string): string {
    const normalizedCode = this.normalizeLanguageCode(languageCode);
    const normalizedRoleId = (roleId || '').trim();
    return normalizedRoleId ? `${normalizedCode}::${normalizedRoleId}` : normalizedCode;
  }

  async initializeLanguage(): Promise<void> {
    const activeLangRaw =
      (await this.indexedDbLanguageService.getActiveLanguage()) ??
      DEFAULT_LANGUAGE_CODE;
    const activeLang = this.normalizeLanguageCode(activeLangRaw);

    const fromDb =
      (await this.indexedDbLanguageService.getLanguage(activeLang)) ??
      (activeLang !== activeLangRaw ? await this.indexedDbLanguageService.getLanguage(activeLangRaw) : null);
    const merged = deepMergeLanguage(DEFAULT_LANGUAGE, fromDb ?? {});

    this.languageStore.setLanguage(activeLang, merged);

    // Keep English dictionary cached for guaranteed offline fallback.
    if (activeLang === DEFAULT_LANGUAGE_CODE && !fromDb) {
      await this.indexedDbLanguageService.saveLanguage(DEFAULT_LANGUAGE_CODE, DEFAULT_LANGUAGE);
    }
    await this.indexedDbLanguageService.setActiveLanguage(activeLang);
  }

  async applyBackendLanguage(languageCode: string, payload: unknown): Promise<LanguageDictionary> {
    const normalizedCode = this.normalizeLanguageCode(languageCode);
    const merged = deepMergeLanguage(DEFAULT_LANGUAGE, payload);

    await this.indexedDbLanguageService.saveLanguage(normalizedCode, merged);
    await this.indexedDbLanguageService.setActiveLanguage(normalizedCode);

    this.languageStore.setLanguage(normalizedCode, merged);
    this.languageAppliedVersionSignal.update((version) => version + 1);
    return merged;
  }

  async switchLanguage(
    languageCode: string,
    fetchLanguage?: () => Promise<unknown>
  ): Promise<LanguageDictionary> {
    const targetCodeRaw = languageCode || DEFAULT_LANGUAGE_CODE;
    const targetCode = this.normalizeLanguageCode(targetCodeRaw);
    const currentCode = this.normalizeLanguageCode(this.languageStore.currentLanguageCode());

    if (currentCode === targetCode) {
      return this.languageStore.currentLanguage();
    }

    const cached =
      (await this.indexedDbLanguageService.getLanguage(targetCode)) ??
      (targetCode !== targetCodeRaw ? await this.indexedDbLanguageService.getLanguage(targetCodeRaw) : null);

    if (cached) {
      const mergedCached = deepMergeLanguage(DEFAULT_LANGUAGE, cached);
      this.languageStore.setLanguage(targetCode, mergedCached);
      await this.indexedDbLanguageService.setActiveLanguage(targetCode);
      return mergedCached;
    }

    const payload = fetchLanguage ? await fetchLanguage() : {};
    return this.applyBackendLanguage(targetCode, payload);
  }

  async clearAllLanguages(): Promise<void> {
    await this.indexedDbLanguageService.clearAll();
    this.languageStore.setLanguage(DEFAULT_LANGUAGE_CODE, DEFAULT_LANGUAGE);
  }

  async clearLanguageCache(languageCode: string, roleId?: string): Promise<void> {
    const normalizedCode = this.normalizeLanguageCode(languageCode);
    const roleScopedKey = this.buildMenuCacheKey(normalizedCode, roleId);

    await this.indexedDbLanguageService.deleteLanguage(normalizedCode);
    await this.indexedDbLanguageService.deleteMenu(normalizedCode);

    if (roleScopedKey !== normalizedCode) {
      await this.indexedDbLanguageService.deleteMenu(roleScopedKey);
    }
  }

  async clearTableSettingsCache(): Promise<void> {
    await this.indexedDbLanguageService.clearAllTableSettings();
  }

  async clearLanguageRelatedCache(): Promise<void> {
    await this.indexedDbLanguageService.clearLanguageRelatedData();
  }

  async saveLanguageMenu(languageCode: string, menu: unknown[], roleId?: string): Promise<void> {
    if (!Array.isArray(menu)) {
      return;
    }

    const normalizedCode = this.normalizeLanguageCode(languageCode);
    const roleScopedKey = this.buildMenuCacheKey(normalizedCode, roleId);

    // Keep plain language key for backward compatibility with existing records.
    await this.indexedDbLanguageService.saveMenu(normalizedCode, menu);

    if (roleScopedKey !== normalizedCode) {
      await this.indexedDbLanguageService.saveMenu(roleScopedKey, menu);
    }
  }

  async getLanguageMenu(languageCode: string, roleId?: string): Promise<unknown[] | null> {
    const normalizedCode = this.normalizeLanguageCode(languageCode);

    const roleScopedKey = this.buildMenuCacheKey(normalizedCode, roleId);
    if (roleScopedKey !== normalizedCode) {
      const roleScoped = await this.indexedDbLanguageService.getMenu(roleScopedKey);
      if (roleScoped) {
        return roleScoped;
      }
    }

    const normalizedCached = await this.indexedDbLanguageService.getMenu(normalizedCode);
    if (normalizedCached) {
      return normalizedCached;
    }

    if (normalizedCode !== languageCode) {
      const legacyRaw = await this.indexedDbLanguageService.getMenu(languageCode);
      if (legacyRaw) {
        return legacyRaw;
      }

      if (roleId) {
        const legacyRawRoleScoped = await this.indexedDbLanguageService.getMenu(
          this.buildMenuCacheKey(languageCode, roleId)
        );
        if (legacyRawRoleScoped) {
          return legacyRawRoleScoped;
        }
      }
    }

    return null;
  }

  translate(key: string): string;
  translate(key: string, fallback?: string): string;
  translate(key: string, fallback?: string, params?: TranslationParams): string;
  translate(key: string, fallback?: string, params?: TranslationParams): string {
    const fromStore = this.resolveFromStore(key);
    if (fromStore) {
      return interpolate(fromStore, params);
    }

    if (fallback) {
      return interpolate(fallback, params);
    }

    const fromDefault = this.resolveFromDefault(key);
    if (fromDefault) {
      return interpolate(fromDefault, params);
    }

    return key;
  }

  button(key: string): string {
    return this.translate(`buttons.${key}`);
  }

  label(key: string): string {
    return this.translate(`label.${key}`);
  }

  placeholder(key: string): string {
    return this.translate(`placeholder.${key}`);
  }

  tooltip(key: string): string {
    return this.translate(`tooltips.${key}`);
  }

  dialog(key: string): string {
    return this.translate(`dialogs.${key}`);
  }

  error(key: string): string {
    return this.translate(`errorMessages.${key}`);
  }

  common(key: string): string {
    return this.translate(`common.${key}`);
  }

  group(key: string): string {
    return this.translate(`group.${key}`);
  }

  tab(key: string): string {
    return this.translate(`tabs.${key}`);
  }

  auth(key: string): string {
    return this.translate(`auth.${key}`);
  }

  navbar(key: string): string {
    return this.translate(`navbar.${key}`);
  }

  verification(key: string): string {
    return this.translate(`verification.${key}`);
  }

  forgotPassword(key: string): string {
    return this.translate(`forgotPassword.${key}`);
  }

  newPassword(key: string): string {
    return this.translate(`newPassword.${key}`);
  }

  private resolveFromStore(key: string): string | null {
    const current = this.languageStore.currentLanguage() as unknown as Record<string, unknown>;
    const value = getValueByPath(current, key);
    return typeof value === 'string' ? value : null;
  }

  private resolveFromDefault(key: string): string | null {
    const fallback = DEFAULT_LANGUAGE as unknown as Record<string, unknown>;
    const value = getValueByPath(fallback, key);
    return typeof value === 'string' ? value : null;
  }

  isValidStructure(payload: unknown): boolean {
    if (!payload || typeof payload !== 'object') {
      return false;
    }

    const value = payload as Record<string, unknown>;
    return LANGUAGE_ROOT_KEYS.every((rootKey) => {
      const section = value[rootKey];
      return section == null || (typeof section === 'object' && !Array.isArray(section));
    });
  }
}
