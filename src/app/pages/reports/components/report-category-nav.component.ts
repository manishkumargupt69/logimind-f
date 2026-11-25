import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { Button } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { TranslationService } from '@/core/i18n/translation.service';
import { CategoryDef } from '../models/reports.models';
import { piIcon } from '../models/reports.icons';
import { translateCategoryLabel } from '../models/reports.util';

@Component({
  selector: 'rpt-category-nav',
  standalone: true,
  imports: [Button, TooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rpt-cat-pane flex flex-col h-full bg-surface-card border-r border-surface-border select-none">
      <!-- Pane Header -->
      <div class="rpt-pane-header flex items-center justify-between px-2.5 py-1.5 border-b border-surface-border bg-slate-50/70 shrink-0">
        @if (!collapsed()) {
          <div class="flex items-center gap-2 min-w-0">
            <i class="pi pi-th-large text-primary text-sm"></i>
            <span class="text-xs font-bold text-slate-700 tracking-wide uppercase truncate">
              {{ t('label.reportModules', 'Report Modules') }}
            </span>
            <span class="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700 font-semibold">
              {{ categories().length }}
            </span>
          </div>
          <p-button
            icon="pi pi-angle-double-left"
            [text]="true"
            [rounded]="true"
            size="small"
            styleClass="w-7 h-7 !p-0 text-slate-500 hover:text-slate-800"
            (onClick)="toggleCollapse.emit()"
            [pTooltip]="t('tooltips.collapseSection', 'Collapse section')"
            tooltipPosition="top" />
        } @else {
          <p-button
            icon="pi pi-angle-double-right"
            [text]="true"
            [rounded]="true"
            size="small"
            styleClass="w-7 h-7 !p-0 mx-auto text-primary"
            (onClick)="toggleCollapse.emit()"
            [pTooltip]="t('tooltips.expandSection', 'Expand section')"
            tooltipPosition="right" />
        }
      </div>

      <!-- Categories Navigation List -->
      <nav class="flex-1 min-h-0 overflow-y-auto p-1 space-y-0.5" aria-label="Report modules">
        @for (c of categories(); track c.id) {
          @if (!collapsed()) {
            <button
              type="button"
              class="rpt-cat-item w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left transition-all duration-150 border-0 cursor-pointer"
              [class.is-active]="c.id === selectedId()"
              [attr.aria-current]="c.id === selectedId() ? 'true' : null"
              (click)="select.emit(c.id)">
              <div
                class="rpt-cat-icon w-6 h-6 rounded flex items-center justify-center shrink-0 transition-colors"
                [class.bg-primary]="c.id === selectedId()"
                [class.text-white]="c.id === selectedId()"
                [class.bg-slate-100]="c.id !== selectedId()"
                [class.text-slate-600]="c.id !== selectedId()">
                <i [class]="icon(c.icon)" class="text-xs"></i>
              </div>
              <span class="rpt-cat-label flex-1 text-xs font-medium truncate" [class.text-primary-700]="c.id === selectedId()" [class.font-semibold]="c.id === selectedId()">
                {{ categoryLabel(c) }}
              </span>
              <span
                class="rpt-cat-badge text-[10px] min-w-[1.25rem] px-1.5 py-0.5 rounded-full text-center shrink-0 font-semibold"
                [class.bg-primary-100]="c.id === selectedId()"
                [class.text-primary-700]="c.id === selectedId()"
                [class.bg-slate-100]="c.id !== selectedId()"
                [class.text-slate-500]="c.id !== selectedId()">
                {{ c.reports.length }}
              </span>
            </button>
          } @else {
            <button
              type="button"
              class="w-9 h-9 rounded-md flex items-center justify-center mx-auto transition-all duration-150 border-0 cursor-pointer"
              [class.bg-primary]="c.id === selectedId()"
              [class.text-white]="c.id === selectedId()"
              [class.shadow-xs]="c.id === selectedId()"
              [class.text-slate-600]="c.id !== selectedId()"
              [class.hover:bg-slate-100]="c.id !== selectedId()"
              (click)="select.emit(c.id)"
              [pTooltip]="categoryLabel(c)"
              tooltipPosition="right">
              <i [class]="icon(c.icon)" class="text-sm"></i>
            </button>
          }
        }
      </nav>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
      min-height: 0;
      overflow: hidden;
    }
    .rpt-cat-pane {
      background: var(--surface-card, #ffffff);
    }
    .rpt-cat-item {
      background: transparent;
      color: var(--text-color, #1e293b);
    }
    .rpt-cat-item:hover {
      background: var(--surface-hover, rgba(0, 0, 0, 0.04));
    }
    .rpt-cat-item.is-active {
      background: rgba(var(--primary-color-rgb, 59, 130, 246), 0.1);
      color: var(--primary-color, #2563eb);
      border-left: 3px solid var(--primary-color, #2563eb);
    }
  `],
})
export class ReportCategoryNavComponent {
  readonly categories = input.required<CategoryDef[]>();
  readonly selectedId = input<string | null>(null);
  readonly collapsed = input<boolean>(false);
  readonly select = output<string>();
  readonly toggleCollapse = output<void>();

  private readonly i18n = inject(TranslationService);
  readonly icon = piIcon;

  t(key: string, fallback: string): string {
    return this.i18n.translate(key, fallback);
  }

  categoryLabel(c: CategoryDef): string {
    this.i18n.language();
    return translateCategoryLabel(this.i18n, c);
  }
}
