import { NgComponentOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { FilterDef } from '../models/reports.models';
import { errorMessage } from '../services/report-form.factory';
import { FILTER_RENDERERS } from './filter-registry';

@Component({
  selector: 'rpt-filter-field',
  standalone: true,
  imports: [NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-field rpt-field" [style.grid-column]="gridColumnStyle()">
      <label class="rpt-field__label" [attr.for]="def().key">
        {{ def().label }}@if (def().required) {<span class="rpt-field__req" aria-hidden="true"> *</span>}
      </label>
      @if (renderer(); as cmp) {
        <ng-container *ngComponentOutlet="cmp; inputs: { def: def(), control: control() }" />
      } @else {
        <small class="rpt-field__err">Unsupported filter type "{{ def().type }}"</small>
      }
      @if (message()) { <small class="rpt-field__err" role="alert">{{ message() }}</small> }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-width: 0;
    }
    .rpt-field {
      display: flex;
      flex-direction: column;
      gap: 3.5px;
      min-width: 0;
    }
    .rpt-field__label {
      margin: 0;
      font-size: 0.8125rem;
      font-weight: 500;
      color: var(--text-color, #334155);
      line-height: 1.2;
    }
    .rpt-field__req {
      color: var(--red-500, #dc2626);
      font-weight: 700;
    }
    .rpt-field__err {
      font-size: 0.72rem;
      color: var(--red-500, #dc2626);
      margin-top: 1px;
    }
    :host ::ng-deep {
      .p-select,
      .p-multiselect,
      .p-inputtext:not(.p-datepicker-input) {
        height: 32px !important;
        min-height: 32px !important;
        font-size: 0.8125rem !important;
      }
      .p-select-label,
      .p-multiselect-label {
        padding: 0.25rem 0.5rem !important;
        font-size: 0.8125rem !important;
        line-height: 1.5 !important;
      }
    }
  `],
})
export class FilterFieldComponent {
  readonly def = input.required<FilterDef>();
  readonly control = input.required<FormControl>();

  readonly renderer = computed(() => {
    const d = this.def();
    if (d.type === 'lazy-dropdown' || d.type === 'lazy-select' || d.source?.type === 'lazy') {
      return FILTER_RENDERERS['lazy-dropdown'] ?? null;
    }
    return FILTER_RENDERERS[d.type] ?? null;
  });
  readonly message = signal('');

  readonly gridColumnStyle = computed(() => {
    const cs = this.def().colSpan;
    if (!cs) return null;
    if (cs === 'full') return '1 / -1';
    return `span ${cs}`;
  });

  constructor() {
    effect(onCleanup => {
      const c = this.control();
      const refresh = () => this.message.set(c.touched || c.dirty ? errorMessage(this.def(), c.errors) : '');
      const sub = c.events.subscribe(refresh);
      refresh();
      onCleanup(() => sub.unsubscribe());
    });
  }
}
