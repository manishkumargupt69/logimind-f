import { Injectable, computed, signal } from '@angular/core';
import { DEFAULT_LANGUAGE, DEFAULT_LANGUAGE_CODE, LanguageDictionary } from './default-language';

interface LanguageState {
  languageCode: string;
  language: LanguageDictionary;
}

@Injectable({
  providedIn: 'root'
})
export class LanguageStore {
  private readonly state = signal<LanguageState>({
    languageCode: DEFAULT_LANGUAGE_CODE,
    language: DEFAULT_LANGUAGE
  });

  readonly stateSnapshot = computed(() => this.state());
  readonly languageSignal = computed(() => this.state().language);
  readonly languageCodeSignal = computed(() => this.state().languageCode);

  setLanguage(languageCode: string, language: LanguageDictionary): void {
    this.state.set({ languageCode, language });
  }

  getLanguage(): LanguageDictionary {
    return this.state().language;
  }

  currentLanguage(): LanguageDictionary {
    return this.state().language;
  }

  currentLanguageCode(): string {
    return this.state().languageCode;
  }
}
