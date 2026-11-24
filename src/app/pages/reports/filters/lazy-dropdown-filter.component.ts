import { ChangeDetectionStrategy, Component, computed, effect, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { FilterDef } from '../models/reports.models';

@Component({
  selector: 'rpt-lazy-dropdown-filter',
  standalone: true,
  imports: [ReactiveFormsModule, LazyDropdownComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-lazy-dropdown
      [formControl]="control()"
      [endpoint]="endpoint()"
      [payload]="currentPayload()"
      [optionLabel]="optionLabel()"
      [optionValue]="optionValue()"
      [labelField]="labelField()"
      [placeholder]="def().placeholder || 'Select'"
      [showClear]="def().clearable !== false"
      [disabled]="!!def().disabled"
      class="w-full">
    </app-lazy-dropdown>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    :host ::ng-deep {
      .lazy-dropdown-wrapper .lazy-dropdown-trigger {
        height: 32px !important;
        min-height: 32px !important;
        padding: 0.25rem 0.5rem !important;
      }
      .lazy-dropdown-wrapper .lazy-dropdown-trigger .lazy-dropdown-value {
        font-size: 0.8125rem !important;
      }
    }
  `],
})
export class LazyDropdownFilterComponent {
  readonly def = input.required<FilterDef>();
  readonly control = input.required<FormControl>();

  readonly currentPayload = signal<any>({});

  readonly endpoint = computed(() => {
    const d = this.def();
    return d.endpoint || d.source?.endpoint || '';
  });

  readonly optionLabel = computed(() => {
    const d = this.def();
    return d.optionLabel || d.source?.labelField || 'nameCode';
  });

  readonly optionValue = computed(() => {
    const d = this.def();
    return d.optionValue || d.source?.valueField || 'id';
  });

  readonly labelField = computed(() => {
    const d = this.def();
    return d.labelField || d.source?.labelField || 'nameCode';
  });

  constructor() {
    effect(onCleanup => {
      const d = this.def();
      const ctrl = this.control();
      const basePayload = d.payload || (d.source as any)?.payload || {};

      const syncPayload = () => {
        const depKey = d.dependsOn || (d.source as any)?.dependsOn;
        if (depKey && ctrl.parent) {
          const depCtrl = ctrl.parent.get(depKey);
          const depVal = depCtrl?.value;
          const mergedFilters = {
            ...(basePayload.filters || {}),
            ...(depVal ? { [depKey]: depVal } : {}),
          };
          this.currentPayload.set({
            ...basePayload,
            ...(Object.keys(mergedFilters).length > 0 ? { filters: mergedFilters } : {}),
          });
        } else {
          this.currentPayload.set({ ...basePayload });
        }
      };

      syncPayload();

      const depKey = d.dependsOn || (d.source as any)?.dependsOn;
      if (depKey && ctrl.parent) {
        const depCtrl = ctrl.parent.get(depKey);
        if (depCtrl) {
          const sub = depCtrl.valueChanges.subscribe(() => {
            // Reset child selection when parent changes
            ctrl.setValue(null);
            syncPayload();
          });
          onCleanup(() => sub.unsubscribe());
        }
      }
    });
  }
}
