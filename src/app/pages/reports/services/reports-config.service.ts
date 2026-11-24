import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, from, map } from 'rxjs';
import { CategoryDef, FilterDef, ReportDef, ReportsConfig } from '../models/reports.models';
import { flattenFilters, isSafeEndpoint, isUnresolvedEndpoint } from '../models/reports.util';

export const REPORTS_CONFIG_URL = 'assets/config/reports.config.json';
const SUPPORTED_FILTER_TYPES = new Set(['select', 'date', 'lazy-dropdown', 'lazy-select', 'lazy-multiselect', 'lazy-multi-select']); // extend together with the renderer registry
const API_PARAM = /^[A-Za-z_][\w.-]*$/;
const byOrder = <T extends { order?: number }>(a: T, b: T) => (a.order ?? 999) - (b.order ?? 999);

@Injectable({ providedIn: 'root' })
export class ReportsConfigService {
  private http = inject(HttpClient, { optional: true });

  load(url: string = REPORTS_CONFIG_URL): Observable<ReportsConfig> {
    if (this.http) {
      const cacheBustUrl = `${url}?t=${Date.now()}`;
      return this.http.get<ReportsConfig>(cacheBustUrl).pipe(
        map(c => this.normalise(c)),
        catchError(() => this.loadFromChunk())
      );
    }
    return this.loadFromChunk();
  }

  private loadFromChunk(): Observable<ReportsConfig> {
    return from(
      import('../assets-config/reports.config.json').then(
        m => ((m as any).default ?? m) as unknown as ReportsConfig
      )
    ).pipe(map(c => this.normalise(c)));
  }

  private normalise(cfg: ReportsConfig): ReportsConfig {
    if (!cfg || cfg.module !== 'reports' || !Array.isArray(cfg.categories)) {
      throw new Error('Invalid reports configuration');
    }
    const categories: CategoryDef[] = cfg.categories
      .filter(c => c.enabled !== false)
      .sort(byOrder)
      .map(c => ({
        ...c,
        reports: (c.reports ?? []).filter(r => r.enabled !== false).sort(byOrder).map(r => this.normaliseReport(r)),
      }));
    return { ...cfg, categories };
  }

  private normaliseReport(r: ReportDef): ReportDef {
    const issues: string[] = [];
    const filterGroups = [...(r.filterGroups ?? [])].sort(byOrder).map(g => ({
      ...g,
      columns: Math.min(Math.max(g.columns ?? 1, 1), 4),
      filters: [...g.filters].sort(byOrder),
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

  private checkFilter(f: FilterDef, keys: Set<string>, issues: string[]) {
    if (!SUPPORTED_FILTER_TYPES.has(f.type)) issues.push(`Filter "${f.key}": unsupported type "${f.type}"`);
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
