import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from 'src/environment/environment';
import { LOGIN_ENDPOINTS, QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';
import { IndexedDbStoreService } from '@/core/i18n/indexeddb-store.service';
import { AppStateStore } from '@/core/i18n/app-state.store';
import { ApiClientService } from '@/core/api/api-client.service';
import { SessionFacade } from '@/core/session/session.facade';
import {
  UOM_WEIGHT_CONVERSION_TO_TON,
  UOM_VOLUME_CONVERSION_TO_CFT,
  UOM_DISTANCE_CONVERSION_TO_KM,
  GLOBAL_APP_CONSTANTS,
  UOM_WEIGHT_OPTIONS,
  UOM_VOLUME_OPTIONS,
  UOM_DISTANCE_OPTIONS,
  UomOption,
} from '../uom-constants';

export interface DefaultUomSettings {
  weight: string;
  volume: string;
  distance: string;
}

@Injectable({ providedIn: 'root' })
export class UomService {
  private readonly http = inject(HttpClient);
  private readonly indexedDb = inject(IndexedDbStoreService);
  private readonly appStateStore = inject(AppStateStore);
  private readonly apiClient = inject(ApiClientService);
  private readonly sessionFacade = inject(SessionFacade);

  private readonly defaultWeightSubject: BehaviorSubject<string>;
  private readonly defaultVolumeSubject: BehaviorSubject<string>;
  private readonly defaultDistanceSubject: BehaviorSubject<string>;

  readonly defaultWeight$: Observable<string>;
  readonly defaultVolume$: Observable<string>;
  readonly defaultDistance$: Observable<string>;

  readonly defaultWeightSignal = signal<string>(GLOBAL_APP_CONSTANTS.DEFAULT_WEIGHT_UNIT);
  readonly defaultVolumeSignal = signal<string>(GLOBAL_APP_CONSTANTS.DEFAULT_VOLUME_UNIT);
  readonly defaultDistanceSignal = signal<string>(GLOBAL_APP_CONSTANTS.DEFAULT_DISTANCE_UNIT);

  constructor() {
    // 1. Synchronously load saved values from local storage/constants for instant render
    const saved = this.loadSavedDefaults();

    this.defaultWeightSignal.set(saved.weight);
    this.defaultVolumeSignal.set(saved.volume);
    this.defaultDistanceSignal.set(saved.distance);

    this.defaultWeightSubject = new BehaviorSubject<string>(saved.weight);
    this.defaultVolumeSubject = new BehaviorSubject<string>(saved.volume);
    this.defaultDistanceSubject = new BehaviorSubject<string>(saved.distance);

    this.defaultWeight$ = this.defaultWeightSubject.asObservable();
    this.defaultVolume$ = this.defaultVolumeSubject.asObservable();
    this.defaultDistance$ = this.defaultDistanceSubject.asObservable();

    // 2. Sync to central AppStateStore
    this.appStateStore.setDefaultUom(saved);

    // 3. Asynchronously hydrate from IndexedDB to ensure cross-session / offline persistence
    void this.hydrateFromIndexedDb();
  }

  get defaultWeightUnit(): string {
    return this.defaultWeightSignal();
  }

  get defaultVolumeUnit(): string {
    return this.defaultVolumeSignal();
  }

  get defaultDistanceUnit(): string {
    return this.defaultDistanceSignal();
  }

  getDefaultUnits(): DefaultUomSettings {
    return {
      weight: this.defaultWeightSignal(),
      volume: this.defaultVolumeSignal(),
      distance: this.defaultDistanceSignal(),
    };
  }

  getDefaultUomPreview(): string {
    const units = this.getDefaultUnits();
    return `${units.weight} / ${units.volume} / ${units.distance}`;
  }

  /**
   * Hydrates default UOM settings from IndexedDB.
   */
  async hydrateFromIndexedDb(): Promise<void> {
    try {
      const dbSettings = await this.indexedDb.getDefaultUom();
      if (dbSettings && (dbSettings.weight || dbSettings.volume || dbSettings.distance)) {
        this.setDefaultUnits(dbSettings, false);
      }
    } catch (err) {
      console.warn('UomService: Failed to hydrate default UOM from IndexedDB', err);
    }
  }

  /**
   * Load saved default measurement units from storage/userData or fallback to GLOBAL_APP_CONSTANTS.
   */
  loadSavedDefaults(): DefaultUomSettings {
    let weight = GLOBAL_APP_CONSTANTS.DEFAULT_WEIGHT_UNIT;
    let volume = GLOBAL_APP_CONSTANTS.DEFAULT_VOLUME_UNIT;
    let distance = GLOBAL_APP_CONSTANTS.DEFAULT_DISTANCE_UNIT;

    try {
      const rawLoginInfo = localStorage.getItem('loginInfo');
      if (rawLoginInfo) {
        const parsed = JSON.parse(rawLoginInfo);
        const userData = parsed?.userData || parsed;
        if (userData?.defaultWeightUom || userData?.defaultWeightUnit || userData?.defaultUom?.weight) {
          weight = userData.defaultWeightUom || userData.defaultWeightUnit || userData.defaultUom.weight;
        }
        if (userData?.defaultVolumeUom || userData?.defaultVolumeUnit || userData?.defaultUom?.volume) {
          volume = userData.defaultVolumeUom || userData.defaultVolumeUnit || userData.defaultUom.volume;
        }
        if (userData?.defaultDistanceUom || userData?.defaultDistanceUnit || userData?.defaultUom?.distance) {
          distance = userData.defaultDistanceUom || userData.defaultDistanceUnit || userData.defaultUom.distance;
        }
      }
    } catch {}

    const localWeight = localStorage.getItem('defaultWeightUom');
    const localVolume = localStorage.getItem('defaultVolumeUom');
    const localDistance = localStorage.getItem('defaultDistanceUom');

    if (localWeight) weight = localWeight;
    if (localVolume) volume = localVolume;
    if (localDistance) distance = localDistance;

    return { weight, volume, distance };
  }

  /**
   * Updates default units in memory, signals, subjects, AppStateStore, and IndexedDB.
   */
  setDefaultUnits(units: Partial<DefaultUomSettings>, persistToIndexedDb: boolean = true): void {
    const current = this.getDefaultUnits();
    const nextWeight = units.weight || current.weight;
    const nextVolume = units.volume || current.volume;
    const nextDistance = units.distance || current.distance;
    const nextSettings: DefaultUomSettings = {
      weight: nextWeight,
      volume: nextVolume,
      distance: nextDistance,
    };

    this.defaultWeightSignal.set(nextWeight);
    this.defaultVolumeSignal.set(nextVolume);
    this.defaultDistanceSignal.set(nextDistance);

    this.defaultWeightSubject.next(nextWeight);
    this.defaultVolumeSubject.next(nextVolume);
    this.defaultDistanceSubject.next(nextDistance);

    // Sync to AppStateStore for application-wide signal and store access
    this.appStateStore.setDefaultUom(nextSettings);

    // Persist to IndexedDB
    if (persistToIndexedDb) {
      void this.indexedDb.saveDefaultUom(nextSettings).catch((err) => {
        console.warn('UomService: Failed to persist default UOM to IndexedDB', err);
      });
    }

    // Persist to LocalStorage & SessionStorage caches
    try {
      localStorage.setItem('defaultWeightUom', nextWeight);
      localStorage.setItem('defaultVolumeUom', nextVolume);
      localStorage.setItem('defaultDistanceUom', nextDistance);

      const rawLoginInfo = localStorage.getItem('loginInfo');
      if (rawLoginInfo) {
        const parsed = JSON.parse(rawLoginInfo);
        if (parsed?.userData) {
          parsed.userData.defaultWeightUom = nextWeight;
          parsed.userData.defaultVolumeUom = nextVolume;
          parsed.userData.defaultDistanceUom = nextDistance;
          parsed.userData.defaultWeightUnit = nextWeight;
          parsed.userData.defaultVolumeUnit = nextVolume;
          parsed.userData.defaultDistanceUnit = nextDistance;
          parsed.userData.defaultUom = nextSettings;
          localStorage.setItem('loginInfo', JSON.stringify(parsed));
        }
      }

      const rawUserData = sessionStorage.getItem('userData');
      if (rawUserData) {
        const parsed = JSON.parse(rawUserData);
        if (parsed?.userData) {
          parsed.userData.defaultWeightUom = nextWeight;
          parsed.userData.defaultVolumeUom = nextVolume;
          parsed.userData.defaultDistanceUom = nextDistance;
          sessionStorage.setItem('userData', JSON.stringify(parsed));
        }
      }
    } catch {}
  }

  /**
   * Save default units: stores in IndexedDB + AppStateStore immediately,
   * and updates user profile on the server.
   */
  saveDefaultUnits(units: DefaultUomSettings): Observable<any> {
    // 1. Immediately persist locally to IndexedDB, AppStateStore, and localStorage
    this.setDefaultUnits(units, true);

    // 2. Call backend API to update user profile on the server
    const loginInfo = this.sessionFacade.getLoginInfo();
    const userId = loginInfo?.userData?.id;

    if (userId) {
      const payload = {
        defaultUom: {
          weight: units.weight,
          volume: units.volume,
          distance: units.distance,
        },
      };
      return this.apiClient.put(`${LOGIN_ENDPOINTS['UPDATE_USER_PROFILE']}/${userId}`, payload);
    }

    return of({ status: 'success', data: units, source: 'local' });
  }

  /**
   * Cleans all default UOM settings from memory, signals, AppStateStore,
   * IndexedDB, and localStorage upon user logout.
   */
  clearOnLogout(): void {
    const defaultWeight = GLOBAL_APP_CONSTANTS.DEFAULT_WEIGHT_UNIT;
    const defaultVolume = GLOBAL_APP_CONSTANTS.DEFAULT_VOLUME_UNIT;
    const defaultDistance = GLOBAL_APP_CONSTANTS.DEFAULT_DISTANCE_UNIT;

    // 1. Reset signals
    this.defaultWeightSignal.set(defaultWeight);
    this.defaultVolumeSignal.set(defaultVolume);
    this.defaultDistanceSignal.set(defaultDistance);

    // 2. Reset RxJS subjects
    this.defaultWeightSubject.next(defaultWeight);
    this.defaultVolumeSubject.next(defaultVolume);
    this.defaultDistanceSubject.next(defaultDistance);

    // 3. Clear from AppStateStore
    this.appStateStore.clearDefaultUom();

    // 4. Remove from IndexedDB
    void this.indexedDb.deleteDefaultUom().catch((err) => {
      console.warn('UomService: Failed to clear default UOM from IndexedDB on logout', err);
    });

    // 5. Remove keys from storage
    try {
      localStorage.removeItem('defaultWeightUom');
      localStorage.removeItem('defaultVolumeUom');
      localStorage.removeItem('defaultDistanceUom');
    } catch {}
  }

  /**
   * Synchronizes default UOM from login info when a user signs in.
   */
  syncFromLoginInfo(loginInfo: any): void {
    const userData = loginInfo?.userData || loginInfo;
    const weight =
      userData?.defaultWeightUom ||
      userData?.defaultWeightUnit ||
      userData?.defaultUom?.weight ||
      GLOBAL_APP_CONSTANTS.DEFAULT_WEIGHT_UNIT;
    const volume =
      userData?.defaultVolumeUom ||
      userData?.defaultVolumeUnit ||
      userData?.defaultUom?.volume ||
      GLOBAL_APP_CONSTANTS.DEFAULT_VOLUME_UNIT;
    const distance =
      userData?.defaultDistanceUom ||
      userData?.defaultDistanceUnit ||
      userData?.defaultUom?.distance ||
      GLOBAL_APP_CONSTANTS.DEFAULT_DISTANCE_UNIT;

    this.setDefaultUnits({ weight, volume, distance }, true);
  }

  /**
   * Resets default units back to factory GLOBAL_APP_CONSTANTS.
   */
  resetToFactoryDefaults(): void {
    this.setDefaultUnits({
      weight: GLOBAL_APP_CONSTANTS.DEFAULT_WEIGHT_UNIT,
      volume: GLOBAL_APP_CONSTANTS.DEFAULT_VOLUME_UNIT,
      distance: GLOBAL_APP_CONSTANTS.DEFAULT_DISTANCE_UNIT,
    });
  }

  getWeightOptions(): UomOption[] {
    return UOM_WEIGHT_OPTIONS;
  }

  getVolumeOptions(): UomOption[] {
    return UOM_VOLUME_OPTIONS;
  }

  getDistanceOptions(): UomOption[] {
    return UOM_DISTANCE_OPTIONS;
  }

  getUomOptions(): Observable<any> {
    return this.http.post(
      `${environment.baseUrls.api}${QUICK_CODE_ENDPOINTS.GET_ALL}`,
      {
        filters: { codeType: 'UOM' },
        sortBy: 'codeValue',
        sortOrder: 'asc',
      }
    );
  }

  private normalizeUomKey(uomKey: string | null | undefined): string {
    if (!uomKey) return '';
    return String(uomKey).trim().toUpperCase().replace(/[\s\-]/g, '_');
  }

  /**
   * Converts a given weight value to raw numeric Ton (Tonne).
   */
  getWeightInTon(val: any, fromUom?: string | null): number {
    if (val === null || val === undefined || val === '') return 0;
    const num = Number(val);
    if (!isFinite(num)) return 0;
    const key = this.normalizeUomKey(fromUom);
    const factor = UOM_WEIGHT_CONVERSION_TO_TON[key] ?? 0.001;
    return num * factor;
  }

  /**
   * Converts a given weight value from fromUom into the current user's default weight unit.
   */
  getWeightInDefaultUom(val: any, fromUom?: string | null): number {
    const tonVal = this.getWeightInTon(val, fromUom);
    const targetKey = this.normalizeUomKey(this.defaultWeightUnit);
    const targetFactor = UOM_WEIGHT_CONVERSION_TO_TON[targetKey] ?? 1;
    if (targetFactor === 0) return tonVal;
    return tonVal / targetFactor;
  }

  /**
   * Converts a given volume value to raw numeric CFT (Cubic Feet).
   */
  getVolumeInCft(val: any, fromUom?: string | null): number {
    if (val === null || val === undefined || val === '') return 0;
    const num = Number(val);
    if (!isFinite(num)) return 0;
    const key = this.normalizeUomKey(fromUom);
    const factor = UOM_VOLUME_CONVERSION_TO_CFT[key] ?? 0.0000353146667;
    return num * factor;
  }

  /**
   * Converts a given volume value from fromUom into the current user's default volume unit.
   */
  getVolumeInDefaultUom(val: any, fromUom?: string | null): number {
    const cftVal = this.getVolumeInCft(val, fromUom);
    const targetKey = this.normalizeUomKey(this.defaultVolumeUnit);
    const targetFactor = UOM_VOLUME_CONVERSION_TO_CFT[targetKey] ?? 1;
    if (targetFactor === 0) return cftVal;
    return cftVal / targetFactor;
  }

  /**
   * Converts a given distance value to raw numeric Km.
   */
  getDistanceInKm(val: any, fromUom?: string | null): number {
    if (val === null || val === undefined || val === '') return 0;
    const num = Number(val);
    if (!isFinite(num)) return 0;
    const key = this.normalizeUomKey(fromUom);
    const factor = UOM_DISTANCE_CONVERSION_TO_KM[key] ?? 1;
    return num * factor;
  }

  /**
   * Converts a given distance value from fromUom into the current user's default distance unit.
   */
  getDistanceInDefaultUom(val: any, fromUom?: string | null): number {
    const kmVal = this.getDistanceInKm(val, fromUom);
    const targetKey = this.normalizeUomKey(this.defaultDistanceUnit);
    const targetFactor = UOM_DISTANCE_CONVERSION_TO_KM[targetKey] ?? 1;
    if (targetFactor === 0) return kmVal;
    return kmVal / targetFactor;
  }

  /**
   * Converts a given weight value and unit to a formatted string using current default weight unit.
   */
  convertWeight(val: any, fromUom?: string | null): string {
    const converted = this.getWeightInDefaultUom(val, fromUom);
    const formatted = parseFloat(converted.toFixed(3));
    return `${formatted} ${this.defaultWeightUnit}`;
  }

  /**
   * Converts a given volume value and unit to a formatted string using current default volume unit.
   */
  convertVolume(val: any, fromUom?: string | null): string {
    const converted = this.getVolumeInDefaultUom(val, fromUom);
    const formatted = parseFloat(converted.toFixed(3));
    return `${formatted} ${this.defaultVolumeUnit}`;
  }

  /**
   * Converts a given distance value and unit to a formatted string using current default distance unit.
   */
  convertDistance(val: any, fromUom?: string | null): string {
    const converted = this.getDistanceInDefaultUom(val, fromUom);
    const formatted = parseFloat(converted.toFixed(2));
    return `${formatted} ${this.defaultDistanceUnit}`;
  }

  /**
   * Backwards compatible methods that format using current default units.
   */
  convertWeightToTon(val: any, fromUom?: string | null): string {
    return this.convertWeight(val, fromUom);
  }

  convertVolumeToCft(val: any, fromUom?: string | null): string {
    return this.convertVolume(val, fromUom);
  }

  convertDistanceToKm(val: any, fromUom?: string | null): string {
    return this.convertDistance(val, fromUom);
  }
}
