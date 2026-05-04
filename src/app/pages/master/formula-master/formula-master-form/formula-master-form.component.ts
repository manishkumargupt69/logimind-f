import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { BOOKING_FORM_VISIBILITY_CONFIG, FieldVisibilityConfig } from '@/pages/booking-request/booking-request-create/booking-form-visibility.config';
import { FormulaMasterService } from '../formula-master.service';
import { FormulaMasterRecord, FormulaToken } from '../formula-master.models';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { DividerModule } from 'primeng/divider';
import { ChipModule } from 'primeng/chip';
import { CardModule } from 'primeng/card';
import { TooltipModule } from 'primeng/tooltip';
import { UtilityService } from '@/layout/service/utility.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { primeNgModules } from '@/importPrimeNg';

type Mode = 'add' | 'edit';

@Component({
  selector: 'app-formula-master-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [UiLabelPipe],
  imports: [
    CommonModule,
    primeNgModules,
    ReactiveFormsModule,
    DropdownModule,
    ButtonModule,
    DividerModule,
    ChipModule,
    CardModule,
    TooltipModule,
    UiLabelPipe
  ],
  templateUrl: './formula-master-form.component.html',
  styleUrl: './formula-master-form.component.scss'
})
export class FormulaMasterFormComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly service = inject(FormulaMasterService);
  private readonly utilityService = inject(UtilityService);
  private readonly uiLabelPipe = inject(UiLabelPipe);

  readonly mode = signal<Mode>('add');
  readonly recordId = signal<string | null>(null);

  readonly documentTypeOptions = signal<Array<{ label: string; value: string }>>([]);
  readonly rateBasisOptions = signal<Array<{ label: string; value: string }>>([]);

  readonly tokens = signal<FormulaToken[]>([]);

  readonly form: FormGroup = this.fb.group({
    documentTypeId: [null, Validators.required],
    rateBasis: [null, Validators.required]
  });

  readonly computableFields = computed(() => {
    const fields = BOOKING_FORM_VISIBILITY_CONFIG.filter((f: FieldVisibilityConfig) => !!f.computable);
    return fields.map((f) => ({
      key: f.key,
      labelKey: `formula.fields.${f.key}`,
      fallbackLabel: this.humanizeKey(f.key)
    }));
  });

  readonly operatorButtons: Array<{ display: string; value: string }> = [
    { display: '+', value: '+' },
    { display: '-', value: '-' },
    { display: '×', value: '*' },
    { display: '/', value: '/' },
    { display: '%', value: '%' },
    { display: '(', value: '(' },
    { display: ')', value: ')' }
  ];

  readonly formulaPreview = computed(() => this.service.toFormulaText(this.tokens()));

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.mode.set('edit');
      this.recordId.set(id);
      this.service.getById(id).subscribe((row) => {
        if (!row) {
          this.utilityService.showWarn(this.uiLabelPipe.transform('messages.recordNotFound', 'Record not found.'));
          this.router.navigate(['/master/formula-master']);
          return;
        }
        this.patchFromRecord(row);
      });
    }
    const state: any = window.history.state;
    if (state && state.viewOnly) {
      this.form.disable({ emitEvent: false });
    }
    // initial dropdown loads
    this.searchDocumentType('');
    this.searchRateBasis('');
  }

  onDocumentTypeFilter(event: any) {
    this.searchDocumentType(event?.filter ?? '');
  }

  onRateBasisFilter(event: any) {
    this.searchRateBasis(event?.filter ?? '');
  }

  addFieldToken(fieldKey: string, display: string) {
    this.tokens.set([...this.tokens(), { type: 'field', value: fieldKey, display }]);
  }

  addFieldFromConfig(field: { key: string; labelKey: string; fallbackLabel: string }) {
    // For formula tokens we save the field key (e.g. totalWeight, unitPrice)
    this.addFieldToken(field.key, field.key);
  }

  addOperatorToken(display: string, value: string) {
    this.tokens.set([...this.tokens(), { type: 'operator', value, display }]);
  }

  backspace() {
    const next = [...this.tokens()];
    next.pop();
    this.tokens.set(next);
  }

  clear() {
    this.form.reset();
    this.tokens.set([]);
  }

  save() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.tokens().length === 0) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.requiredValidation', 'Please fill all required fields.')
      );
      return;
    }

    const docTypeId = this.form.get('documentTypeId')?.value;
    const docLabel = this.documentTypeOptions().find((o) => o.value === docTypeId)?.label ?? '';
    const payload = {
      documentTypeId: docTypeId,
      documentTypeLabel: docLabel,
      rateBasis: this.form.get('rateBasis')?.value,
      tokens: this.tokens()
    };

    const id = this.recordId();
    if (this.mode() === 'edit' && id) {
      this.service.update(id, payload).subscribe((res) => {
        if (res) {
          this.utilityService.showSuccess(res?.message || this.uiLabelPipe.transform('messages.updatedSuccessfully', 'Updated successfully.'));
          this.router.navigate(['/master/config/master-configs']);
        } else {
          this.utilityService.showError(this.uiLabelPipe.transform('messages.updateFailed', 'Update failed.'));
        }
      });
      return;
    }

    this.service.create(payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || this.uiLabelPipe.transform('messages.savedSuccessfully', 'Saved successfully.'));
        this.router.navigate(['/master/config/master-configs']);
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || this.uiLabelPipe.transform('messages.saveFailed', 'Save failed.'));
      }
    });
  }

  cancel() {
    this.router.navigate(['/master/config/master-configs']);
  }

  private patchFromRecord(row: FormulaMasterRecord) {
    this.form.patchValue({
      documentTypeId: row.documentTypeId,
      rateBasis: row.rateBasis
    });
    this.tokens.set(row.tokens || []);
  }

  private searchDocumentType(term: string) {
    this.service.searchDocumentTypes(term).subscribe((opts) => this.documentTypeOptions.set(opts || []));
  }

  private searchRateBasis(term: string) {
    this.service.searchRateBasis(term).subscribe((opts) => this.rateBasisOptions.set(opts || []));
  }

  private humanizeKey(key: string): string {
    return key
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/_/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^./, (s) => s.toUpperCase());
  }
}
