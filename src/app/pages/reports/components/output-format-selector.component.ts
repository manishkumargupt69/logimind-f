import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { TranslationService } from '@/core/i18n/translation.service';
import { OutputFormatDef } from '../models/reports.models';
import { piIcon } from '../models/reports.icons';

@Component({
  selector: 'rpt-output-format',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-1.5 select-none">
      <span class="text-xs font-semibold text-slate-700 tracking-wide uppercase">
        {{ t('label.outputFormat', 'Output Format') }}
      </span>
      <div class="flex flex-wrap gap-2" role="radiogroup" aria-label="Output format">
        @for (f of formats(); track f.id) {
          <label
            class="rpt-fmt-card flex items-center gap-2.5 px-3 py-2 rounded-lg border transition-all duration-150 cursor-pointer"
            [class.is-active]="f.id === selectedId()"
            [class.opacity-50]="disabled()">
            <input
              type="radio"
              name="rpt-format"
              class="sr-only"
              [value]="f.id"
              [checked]="f.id === selectedId()"
              [disabled]="disabled()"
              (change)="select.emit(f.id)" />
            <div
              class="w-6 h-6 rounded flex items-center justify-center shrink-0"
              [class.bg-red-50]="f.id === 'pdf'"
              [class.bg-emerald-50]="f.id === 'xlsx' || f.id === 'excel'"
              [class.bg-blue-50]="f.id === 'csv'">
              <i
                [class]="icon(f.icon || f.id)"
                class="text-xs"
                [class.text-red-600]="f.id === 'pdf'"
                [class.text-emerald-600]="f.id === 'xlsx' || f.id === 'excel'"
                [class.text-blue-600]="f.id === 'csv'"></i>
            </div>
            <div class="flex flex-col">
              <span class="text-xs font-semibold text-slate-800" [class.text-primary-700]="f.id === selectedId()">
                {{ f.label }}
              </span>
              <span class="text-[10px] text-slate-400 uppercase font-mono">
                .{{ f.extension }}
              </span>
            </div>
            <div
              class="w-4 h-4 rounded-full border flex items-center justify-center ml-2 transition-colors"
              [class.border-primary]="f.id === selectedId()"
              [class.bg-primary]="f.id === selectedId()"
              [class.border-slate-300]="f.id !== selectedId()">
              @if (f.id === selectedId()) {
                <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
              }
            </div>
          </label>
        }
      </div>
    </div>
  `,
  styles: [`
    .rpt-fmt-card {
      background: var(--surface-card, #ffffff);
      border-color: var(--surface-border, #e2e8f0);
    }
    .rpt-fmt-card:hover {
      border-color: var(--primary-color, #3b82f6);
      background: var(--surface-hover, rgba(0, 0, 0, 0.02));
    }
    .rpt-fmt-card.is-active {
      border-color: var(--primary-color, #2563eb);
      background: rgba(var(--primary-color-rgb, 59, 130, 246), 0.08);
      box-shadow: 0 0 0 1px var(--primary-color, #2563eb);
    }
  `],
})
export class OutputFormatSelectorComponent {
  readonly formats = input.required<OutputFormatDef[]>();
  readonly selectedId = input<string | null>(null);
  readonly disabled = input(false);
  readonly select = output<string>();

  private readonly i18n = inject(TranslationService);
  readonly icon = piIcon;

  t(key: string, fallback: string): string {
    return this.i18n.translate(key, fallback);
  }
}
