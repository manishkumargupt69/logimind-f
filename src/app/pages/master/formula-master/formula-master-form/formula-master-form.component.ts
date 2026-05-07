import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { FORMULA_FIELD_CONFIG } from '@/pages/utility/formula-master.config';
import { FormulaMasterService } from '../formula-master.service';
import { FormulaMasterRecord, FormulaToken } from '../formula-master.models';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { CardModule } from 'primeng/card';
import { TooltipModule } from 'primeng/tooltip';
import { TableModule } from 'primeng/table';
import { UtilityService } from '@/layout/service/utility.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { primeNgModules } from '@/importPrimeNg';

type Mode = 'add' | 'edit';

interface SavedFormulaEntry {
  rateBasis: string;
  documentTypeId: string;
  documentTypeLabel: string;
  tokens: FormulaToken[];
}

/** Rate token is always the default starting token in every formula */
const RATE_TOKEN: FormulaToken = { type: 'field', value: 'rate', display: 'Rate' };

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
    CardModule,
    TooltipModule,
    TableModule,
    UiLabelPipe
  ],
  templateUrl: './formula-master-form.component.html',
  styleUrl: './formula-master-form.component.scss'
})
export class FormulaMasterFormComponent {
  private readonly route         = inject(ActivatedRoute);
  private readonly router        = inject(Router);
  private readonly fb            = inject(FormBuilder);
  private readonly service       = inject(FormulaMasterService);
  private readonly utilityService = inject(UtilityService);
  private readonly uiLabelPipe   = inject(UiLabelPipe);

  readonly mode      = signal<Mode>('add');
  readonly recordId  = signal<string | null>(null);

  readonly documentTypeOptions = signal<Array<{ label: string; value: string }>>([]);
  readonly rateBasisOptions    = signal<Array<{ label: string; value: string }>>([]);

  // ── Default formula starts with Rate token ─────────────────────────
  readonly tokens        = signal<FormulaToken[]>([{ ...RATE_TOKEN }]);
  readonly savedFormulas = signal<SavedFormulaEntry[]>([]);
  readonly editingIndex  = signal<number | null>(null);

  readonly form: FormGroup = this.fb.group({
    documentTypeId: [null, Validators.required],
    rateBasis:      [null, Validators.required]
  });

  /** Fields from config — Rate is NOT included here, it's hardcoded separately */
  computableFields: Array<{ key: string; label: string }> = [];

  readonly operatorButtons: Array<{ display: string; value: string }> = [
    { display: '+', value: '+' },
    { display: '-', value: '-' },
    { display: '×', value: '*' },
    { display: '÷', value: '/' }
  ];

  readonly formulaPreview = computed(() => this.service.toFormulaText(this.tokens()));

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.mode.set('edit');
      this.recordId.set(id);
      this.service.getById(id).subscribe((row) => {
        if (!row) {
          this.utilityService.showWarn(
            this.uiLabelPipe.transform('messages.recordNotFound', 'Record not found.')
          );
          this.router.navigate(['/master/formula-master']);
          return;
        }
        this.patchFromRecord(row);
      });
    }

    const state: any = window.history.state;
    if (state?.viewOnly) {
      this.form.disable({ emitEvent: false });
    }

    this.searchDocumentType('');
    this.searchRateBasis('');
  }

  // ── Doc type change ────────────────────────────────────────────────
  onDocTypeChange(event: any) {
    // Reset formula to just Rate when doc type changes
    this.tokens.set([{ ...RATE_TOKEN }]);
    const docLabel =
      this.documentTypeOptions().find(o => o.value === event.value)?.label ?? '';
    this.computableFields = FORMULA_FIELD_CONFIG[docLabel] || [];
  }

  /** Returns only config fields (Rate is separate/hardcoded in template) */
  getConfigFields(): Array<{ key: string; label: string }> {
    return this.computableFields || [];
  }

  // ── Filter events ──────────────────────────────────────────────────
  onDocumentTypeFilter(event: any) { this.searchDocumentType(event?.filter ?? ''); }
  onRateBasisFilter(event: any)    { this.searchRateBasis(event?.filter ?? '');    }

  // ── Token builders ─────────────────────────────────────────────────
  /** Add hardcoded Rate field token */
  addRateField() {
    this.tokens.set([...this.tokens(), { ...RATE_TOKEN }]);
  }

  addFieldFromConfig(field: { key: string; label: string }) {
    this.tokens.set([...this.tokens(), { type: 'field', value: field.key, display: field.label }]);
  }

  addOperatorToken(display: string, value: string) {
    this.tokens.set([...this.tokens(), { type: 'operator', value, display }]);
  }

  /** Remove last token; never goes below empty (user can clear all) */
  backspace() {
    const next = [...this.tokens()];
    next.pop();
    this.tokens.set(next);
  }

  /** Clear all tokens then restore Rate as default starting token */
  clearTokens() {
    this.tokens.set([{ ...RATE_TOKEN }]);
  }

  // ── List management ────────────────────────────────────────────────
  addToList() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.tokens().length === 0) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform(
          'errorMessages.requiredValidation',
          'Please fill all required fields and build a formula.'
        )
      );
      return;
    }

    const docTypeId = this.form.get('documentTypeId')?.value;
    const docLabel  =
      this.documentTypeOptions().find(o => o.value === docTypeId)?.label ?? '';

    const entry: SavedFormulaEntry = {
      rateBasis:         this.form.get('rateBasis')?.value,
      documentTypeId:    docTypeId,
      documentTypeLabel: docLabel,
      tokens:            [...this.tokens()]
    };

    const idx = this.editingIndex();
    if (idx !== null) {
      const list = [...this.savedFormulas()];
      list[idx] = entry;
      this.savedFormulas.set(list);
      this.editingIndex.set(null);
    } else {
      this.savedFormulas.set([...this.savedFormulas(), entry]);
    }

    // Reset form and restore Rate as default token
    this.tokens.set([{ ...RATE_TOKEN }]);
    this.form.reset();
    this.computableFields = [];
  }

  editRow(index: number) {
    const row = this.savedFormulas()[index];
    this.form.patchValue({
      documentTypeId: row.documentTypeId,
      rateBasis:      row.rateBasis
    });
    this.computableFields = FORMULA_FIELD_CONFIG[row.documentTypeLabel] || [];
    this.tokens.set([...row.tokens]);
    this.editingIndex.set(index);
  }

  removeRow(index: number) {
    const list = [...this.savedFormulas()];
    list.splice(index, 1);
    this.savedFormulas.set(list);
    if (this.editingIndex() === index) {
      this.editingIndex.set(null);
      this.tokens.set([{ ...RATE_TOKEN }]);
      this.form.reset();
      this.computableFields = [];
    }
  }

  // ── Reset all ──────────────────────────────────────────────────────
  clear() {
    this.form.reset();
    this.tokens.set([{ ...RATE_TOKEN }]);
    this.savedFormulas.set([]);
    this.editingIndex.set(null);
    this.computableFields = [];
  }

  // ── Bulk save ──────────────────────────────────────────────────────
  saveAll() {
    if (this.savedFormulas().length === 0) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform(
          'messages.noFormulasToSave',
          'Please add at least one formula before saving.'
        )
      );
      return;
    }

    const payload = this.savedFormulas();
    const id      = this.recordId();

    if (this.mode() === 'edit' && id) {
      this.service.update(id, payload as any).subscribe(res => {
        if (res) {
          this.utilityService.showSuccess(
            res?.message ||
            this.uiLabelPipe.transform('messages.updatedSuccessfully', 'Updated successfully.')
          );
          this.router.navigate(['/master/config/master-configs']);
        } else {
          this.utilityService.showError(
            this.uiLabelPipe.transform('messages.updateFailed', 'Update failed.')
          );
        }
      });
      return;
    }

    this.service.create(payload as any).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(
          res?.message ||
          this.uiLabelPipe.transform('messages.savedSuccessfully', 'Saved successfully.')
        );
        this.router.navigate(['/master/config/master-configs']);
      },
      error: (err: any) => {
        this.utilityService.showError(
          err?.error?.message ||
          this.uiLabelPipe.transform('messages.saveFailed', 'Save failed.')
        );
      }
    });
  }

  cancel() {
    this.router.navigate(['/master/config/master-configs']);
  }

  // ── Private helpers ────────────────────────────────────────────────
  private patchFromRecord(row: FormulaMasterRecord) {
    const records: any[] = Array.isArray(row) ? row : [row];
    this.savedFormulas.set(
      records.map((r: any) => ({
        rateBasis:         r.rateBasis,
        documentTypeId:    r.documentTypeId,
        documentTypeLabel: r.documentTypeLabel ?? '',
        tokens:            r.tokens || []
      }))
    );
  }

  private searchDocumentType(term: string) {
    this.service.searchDocumentTypes(term)
      .subscribe(opts => this.documentTypeOptions.set(opts || []));
  }

  private searchRateBasis(term: string) {
    this.service.searchRateBasis(term)
      .subscribe(opts => this.rateBasisOptions.set(opts || []));
  }
}