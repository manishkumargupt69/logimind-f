import { InjectionToken } from '@angular/core';
import { FilterDef, FilterVisibility, ReportDef } from './reports.models';

/** Override if the app prefixes API calls itself (e.g. environment.apiUrl). */
export const REPORTS_API_BASE = new InjectionToken<string>('REPORTS_API_BASE', {
  providedIn: 'root',
  factory: () => '',
});

export const flattenFilters = (r: ReportDef): FilterDef[] => r.filterGroups.flatMap(g => g.filters);

export const isUnresolvedEndpoint = (e?: string): boolean => !e || e.startsWith('EXISTING_');

/** Relative endpoints only – never call another origin from JSON. */
export const isSafeEndpoint = (e: string): boolean => !/^([a-z][a-z0-9+.-]*:)?\/\//i.test(e) && !/^javascript:/i.test(e);

export function parseYmd(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}

/** Local yyyy-MM-dd (toISOString would shift the day in IST). */
export function toYmd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const isEmpty = (v: unknown) => v == null || v === '' || (Array.isArray(v) && !v.length);

export function isVisible(v: FilterVisibility | undefined, values: Record<string, unknown>): boolean {
  if (!v) return true;
  const cur = values[v.key];
  switch (v.operator ?? 'eq') {
    case 'eq': return cur === v.value;
    case 'neq': return cur !== v.value;
    case 'in': return Array.isArray(v.value) && v.value.includes(cur);
    case 'notEmpty': return !isEmpty(cur);
    case 'empty': return isEmpty(cur);
    default: return true;
  }
}
