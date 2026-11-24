import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { FilterFieldComponent } from '../filters/filter-field.component';
import { FilterGroupDef, ReportDef } from '../models/reports.models';
import { ReportForm } from '../services/report-form.factory';

@Component({
  selector: 'rpt-filter-form',
  standalone: true,
  imports: [ReactiveFormsModule, FilterFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form [formGroup]="form()" (ngSubmit)="$event.preventDefault()" class="rpt-form">
      @for (g of groups(); track g.id) {
        <div class="rpt-group">
          @if (g.collapsible) {
            <button
              type="button"
              class="rpt-group__head is-toggle flex items-center gap-1.5 w-full text-left font-semibold text-xs text-slate-700 uppercase tracking-wider mb-2 p-0 border-0 bg-transparent cursor-pointer"
              [attr.aria-expanded]="!isCollapsed(g)"
              (click)="toggle(g)">
              <i class="pi text-xs text-primary" [class.pi-chevron-down]="!isCollapsed(g)" [class.pi-chevron-right]="isCollapsed(g)"></i>
              <span>{{ g.label }}</span>
            </button>
          }
          @if (!isCollapsed(g)) {
            <div class="rpt-group__grid" [class.is-dynamic]="isDynamic()">
              @for (f of visibleFilters(g); track f.key) {
                <rpt-filter-field [def]="f" [control]="form().controls[f.key]" />
              }
            </div>
          }
        </div>
      }
    </form>
  `,
  styles: [`
    .rpt-form {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }
    .rpt-group {
      margin: 0;
      container-type: inline-size;
    }
    .rpt-group__grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      row-gap: 0.6rem;
      column-gap: 0.9rem;
      align-items: start;
    }

    @container (max-width: 260px) {
      .rpt-group__grid {
        grid-template-columns: 1fr;
      }
    }

    @container (min-width: 620px) and (max-width: 880px) {
      .rpt-group__grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }

    @container (min-width: 881px) and (max-width: 1140px) {
      .rpt-group__grid {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
    }

    @container (min-width: 1141px) and (max-width: 1400px) {
      .rpt-group__grid {
        grid-template-columns: repeat(5, minmax(0, 1fr));
      }
    }

    @container (min-width: 1401px) {
      .rpt-group__grid {
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      }
    }
  `],
})
export class DynamicFilterFormComponent {
  readonly report = input.required<ReportDef>();
  readonly form = input.required<ReportForm>();
  readonly hidden = input.required<ReadonlySet<string>>();
  readonly isDynamic = input<boolean>(false);

  private collapsed = signal<ReadonlySet<string>>(new Set());

  readonly groups = computed<FilterGroupDef[]>(() =>
    this.report().filterGroups.filter(g => g.filters.some(f => !this.hidden().has(f.key))));

  visibleFilters = (g: FilterGroupDef) => g.filters.filter(f => !this.hidden().has(f.key));

  isCollapsed(g: FilterGroupDef): boolean {
    const s = this.collapsed();
    return g.collapsible ? (s.has(g.id) ? !g.collapsed : !!g.collapsed) : false;
  }

  /** collapsed set stores groups whose state was flipped from the configured default */
  toggle(g: FilterGroupDef) {
    const next = new Set(this.collapsed());
    next.has(g.id) ? next.delete(g.id) : next.add(g.id);
    this.collapsed.set(next);
  }
}
