import { Injectable } from '@angular/core';

export interface ListState {
  filterModel: any;
  sortModel: any;
  page: number;
  limit?: number;
  searchString: string;
  selectedRow: any;
  tableKey?: string;
  routeUrl?: string;
  parsedFilters?: any;
  hasActiveFilters?: boolean;
  timestamp?: number;
}

@Injectable({ providedIn: 'root' })
export class ListStateService {
  private readonly states = new Map<string, ListState>();
  private readonly extras = new Map<string, any>();
  private readonly routeStates = new Map<string, string>();

  private normalizeRoute(routeUrl: string): string {
    return (routeUrl || '').split('?')[0].split('#')[0].trim();
  }

  save(tableKey: string, state: ListState): void {
    const enrichedState = { ...state, tableKey };
    this.states.set(tableKey, enrichedState);
    if (state.routeUrl) {
      this.routeStates.set(this.normalizeRoute(state.routeUrl), tableKey);
    }
  }

  get(tableKey: string): ListState | null {
    return this.states.get(tableKey) ?? null;
  }

  hasPreservedFilters(tableKey: string): boolean {
    const state = this.get(tableKey);
    return !!(state?.filterModel && Object.keys(state.filterModel).length > 0);
  }

  getStateForRoute(routeUrl: string): ListState | null {
    const key = this.routeStates.get(this.normalizeRoute(routeUrl));
    return key ? this.get(key) : null;
  }

  clear(tableKey: string): void {
    this.states.delete(tableKey);
    for (const [route, key] of this.routeStates.entries()) {
      if (key === tableKey) {
        this.routeStates.delete(route);
      }
    }
  }

  clearRoute(routeUrl: string): void {
    const normalized = this.normalizeRoute(routeUrl);
    const key = this.routeStates.get(normalized);
    if (key) {
      this.routeStates.delete(normalized);
    }
  }

  clearAll(): void {
    this.states.clear();
    this.extras.clear();
    this.routeStates.clear();
  }

  saveExtra(key: string, data: any): void {
    this.extras.set(key, data);
  }

  getExtra(key: string): any {
    return this.extras.get(key) ?? null;
  }

  clearExtra(key: string): void {
    this.extras.delete(key);
  }
}
