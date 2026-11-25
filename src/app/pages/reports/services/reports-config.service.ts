import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import { CategoryDef, FilterDef, ReportDef, ReportsConfig } from '../models/reports.models';
import { flattenFilters, isSafeEndpoint, isUnresolvedEndpoint, mergeFilterDef } from '../models/reports.util';

export const REPORTS_CONFIG_URL = 'assets/config/reports.config.json';
export const REPORT_FILTERS_CONFIG_URL = 'assets/config/report-filters.config.json';

const SUPPORTED_FILTER_TYPES = new Set(['select', 'date', 'lazy-dropdown', 'lazy-select', 'lazy-multiselect', 'lazy-multi-select']);
const API_PARAM = /^[A-Za-z_][\w.-]*$/;
const byOrder = <T extends { order?: number }>(a: T, b: T) => (a.order ?? 999) - (b.order ?? 999);

@Injectable({ providedIn: 'root' })
export class ReportsConfigService {
  private readonly http = inject(HttpClient);

  load(
    url: string = REPORTS_CONFIG_URL,
    filtersUrl: string = REPORT_FILTERS_CONFIG_URL
  ): Observable<ReportsConfig> {
    const bust = (u: string) => `${u}?t=${Date.now()}`;
    return forkJoin({
      cfg: this.http.get<ReportsConfig>(bust(url)),
      sharedFilters: this.http.get<any>(bust(filtersUrl)).pipe(
        catchError(err => {
          console.warn('Could not load report-filters.config.json:', err);
          return of({ filters: {} });
        })
      ),
    }).pipe(
      map(({ cfg, sharedFilters }) => {
        const filterMap = this.buildFilterMap(sharedFilters);
        return this.normalise(cfg, filterMap);
      })
    );
  }

  private buildFilterMap(raw: any): Map<string, FilterDef> {
    const map = new Map<string, FilterDef>();
    if (!raw) return map;
    const dict = raw.filters ?? raw;
    if (Array.isArray(dict)) {
      for (const f of dict) {
        if (f && typeof f === 'object' && f.key) map.set(f.key, f);
      }
    } else if (typeof dict === 'object') {
      for (const [k, v] of Object.entries(dict)) {
        if (v && typeof v === 'object') {
          const f = v as FilterDef;
          map.set(f.key || k, { ...f, key: f.key || k });
        }
      }
    }
    return map;
  }

  private normalise(cfg: ReportsConfig, filterMap: Map<string, FilterDef>): ReportsConfig {
    if (!cfg || cfg.module !== 'reports' || !Array.isArray(cfg.categories)) {
      throw new Error('Invalid reports configuration');
    }
    const categories: CategoryDef[] = cfg.categories
      .filter(c => c.enabled !== false)
      .sort(byOrder)
      .map(c => ({
        ...c,
        reports: (c.reports ?? [])
          .filter(r => r.enabled !== false)
          .sort(byOrder)
          .map(r => this.normaliseReport(r, filterMap)),
      }));
    return { ...cfg, categories };
  }

  private normaliseReport(r: ReportDef, filterMap: Map<string, FilterDef>): ReportDef {
    const issues: string[] = [];
    const filterGroups = [...(r.filterGroups ?? [])].sort(byOrder).map(g => ({
      ...g,
      columns: Math.min(Math.max(g.columns ?? 1, 1), 4),
      filters: (g.filters ?? [])
        .map((f, idx) => this.resolveFilter(f, idx, filterMap, issues))
        .sort(byOrder),
    }));
    const outputFormats = (r.outputFormats ?? []).filter(f => f.enabled !== false);
    const out: ReportDef = { ...r, filterGroups, outputFormats, configIssues: issues };

    const filters = flattenFilters(out);
    const keys = new Set<string>();
    for (const f of filters) {
      if (keys.has(f.key)) issues.push(`Duplicate filter key "${f.key}"`);
      keys.add(f.key);
    }
    for (const f of filters) this.checkFilter(f, keys, issues);

    if (!outputFormats.length) issues.push('No output formats enabled');
    if (!outputFormats.some(f => f.id === r.defaultOutputFormat)) out.defaultOutputFormat = outputFormats[0]?.id;
    if (r.api?.requestMapping && r.api.requestMapping !== 'filters') issues.push(`Unsupported requestMapping "${r.api.requestMapping}"`);

    for (const e of [r.api?.endpoint, ...Object.values(r.api?.endpoints ?? {})]) this.checkEndpoint(e, 'Report API', issues);
    return out;
  }

  private resolveFilter(
    f: FilterDef | string,
    index: number,
    filterMap: Map<string, FilterDef>,
    issues: string[]
  ): FilterDef {
    if (typeof f === 'string') {
      const base = filterMap.get(f);
      if (base) {
        return { ...base, order: base.order ?? index + 1 };
      }
      issues.push(`Referenced filter "${f}" not found in report-filters.config.json`);
      return { key: f, label: f, type: 'text', order: index + 1 };
    }

    const refKey = (f as any).ref ?? f.key;
    const base = filterMap.get(refKey);
    if (base) {
      const merged = mergeFilterDef(base, f);
      merged.key = f.key || refKey;
      return merged;
    }

    if (!f.type) {
      issues.push(`Filter "${f.key}": type is missing and no matching filter in report-filters.config.json`);
    }
    return f;
  }

  private checkFilter(f: FilterDef, keys: Set<string>, issues: string[]) {
    if (!f.type || !SUPPORTED_FILTER_TYPES.has(f.type)) issues.push(`Filter "${f.key}": unsupported type "${f.type}"`);
    if (f.apiParameter && !API_PARAM.test(f.apiParameter)) issues.push(`Filter "${f.key}": invalid apiParameter`);
    for (const ref of [f.validation?.greaterThanOrEqual, f.validation?.lessThanOrEqual, f.visibility?.key, f.dependsOn]) {
      if (ref && !keys.has(ref)) issues.push(`Filter "${f.key}": references unknown filter "${ref}"`);
    }
    if (f.type === 'select') {
      if (!f.source) issues.push(`Filter "${f.key}": select needs a source`);
      else if (f.source.type === 'api') this.checkEndpoint(f.source.endpoint, `Filter "${f.key}"`, issues);
    }
    if (f.type === 'lazy-dropdown' || f.type === 'lazy-select' || f.type === 'lazy-multiselect' || f.type === 'lazy-multi-select') {
      const ep = f.endpoint || f.source?.endpoint;
      if (!ep) issues.push(`Filter "${f.key}": lazy dropdown needs an endpoint`);
      else this.checkEndpoint(ep, `Filter "${f.key}"`, issues);
    }
  }

  private checkEndpoint(e: string | undefined, who: string, issues: string[]) {
    if (isUnresolvedEndpoint(e)) issues.push(`${who}: endpoint not configured (${e ?? 'missing'})`);
    else if (!isSafeEndpoint(e!)) issues.push(`${who}: absolute URLs are not allowed`);
  }
}

