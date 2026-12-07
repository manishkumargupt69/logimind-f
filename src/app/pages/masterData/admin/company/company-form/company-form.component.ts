import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';

import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { MobileCountryInputComponent } from '@/shared/components/mobile-country-input/mobile-country-input.component';
import {
  SortableFilterColumn,
  SortableFilterTableComponent
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import {
  AdminService,
  CompanyFormPayload,
  CompanyGstDetailItem,
  CompanyRecord
} from '../../admin.service';

interface LookupOption {
  id: string;
  nameCode?: string;
  name?: string;
  code?: string;
  stateCode?: string;
  areaId?: string;
}

interface GstTableRowView {
  address1: string;
  address2: string;
  stateName: string;
  gstNo: string;
}

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const TAN_REGEX = /^[A-Z]{4}[0-9]{5}[A-Z]$/;
const CIN_REGEX = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/;
const MAX_GST_ROWS = 20;

@Component({
  selector: 'app-company-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    TooltipModule,
    LazyDropdownComponent,
    SortableFilterTableComponent,
    MobileCountryInputComponent
  ],
  templateUrl: './company-form.component.html',
  styleUrl: './company-form.component.scss'
})
export class CompanyFormComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly adminService = inject(AdminService);
  private readonly utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private readonly destroy$ = new Subject<void>();
  private readonly navigationInfo: Record<string, unknown>;

  readonly endpoints = this.adminService.companyDropdownEndpoints;
  readonly statePayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: { id: true, nameCode: true, stateCode: true }
  };

  cityPayload: Record<string, unknown> = this.buildCityPayload(null);
  postalCodePayload: Record<string, unknown> = this.buildPostalCodePayload(null);

  readonly postalCodeResponseTransform = (response: {
    data?: { data?: Array<{ area?: LookupOption[] }> };
  }): LookupOption[] => {
    const areas = response?.data?.data?.flatMap((postalCode) => postalCode?.area || []) || [];
    return [...areas].sort((a, b) => String(a.code || '').localeCompare(String(b.code || '')));
  };

  companyForm!: FormGroup;
  gstRowForm!: FormGroup;

  selectedStateOption: LookupOption | null = null;
  selectedCityOption: LookupOption | null = null;
  selectedPostalCodeOption: LookupOption | null = null;
  gstRowStateOptions: Record<number, LookupOption> = {};
  gstFormStateOption: LookupOption | null = null;

  companyId: string | null = null;
  returnUrl = '/masterData/admin/company';
  addEditType: 'Save' | 'Update' = 'Save';
  private initialDetailData: CompanyRecord | null = null;

  readonly isReadOnly = signal(false);
  readonly isSubmitting = signal(false);
  readonly showGstForm = signal(true);
  readonly editingGstIndex = signal<number | null>(null);
  readonly gstTableRows = signal<GstTableRowView[]>([]);

  readonly gstColumns = computed<SortableFilterColumn[]>(() => {
    this.translationService.languageAppliedVersion();
    return [
      { key: 'address1', header: this.t('label.address', 'Address'), minWidth: '12rem', sortable: true, filterable: true },
      { key: 'address2', header: this.t('label.address2', 'Address 2'), minWidth: '10rem', sortable: true, filterable: true },
      { key: 'stateName', header: this.t('label.stateName', 'State Name'), minWidth: '11rem', sortable: true, filterable: true },
      { key: 'gstNo', header: this.t('label.gstNo', 'GST No'), minWidth: '12rem', sortable: true, filterable: true }
    ];
  });

  get gstDetailArray(): FormArray<FormGroup> {
    return this.companyForm.get('gstDetail') as FormArray<FormGroup>;
  }

  constructor() {
    const currentNav = this.router.getCurrentNavigation();
    this.navigationInfo =
      (currentNav?.extras?.info as Record<string, unknown>) ||
      (window.history.state?.info as Record<string, unknown>) ||
      (window.history.state as Record<string, unknown>) ||
      {};
  }

  ngOnInit(): void {
    this.buildForms();
    this.companyForm.get('panNo')?.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.applyGstPrefix();
    });
    this.hydrateFromNavigation();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private buildForms(): void {
    this.companyForm = this.fb.group({
      name: ['', [Validators.required]],
      legalName: ['', [Validators.required]],
      phone: ['', [Validators.required]],
      countryId: [null as string | null],
      email: ['', [Validators.required, Validators.email]],
      address1: ['', [Validators.required]],
      address2: [''],
      stateId: [null as string | null, [Validators.required]],
      cityId: [null as string | null, [Validators.required]],
      postalCodeId: [null as string | null, [Validators.required]],
      panNo: ['', [Validators.minLength(10), Validators.maxLength(10), Validators.pattern(PAN_REGEX)]],
      tanNo: ['', [Validators.pattern(TAN_REGEX)]],
      CIN: ['', [Validators.pattern(CIN_REGEX)]],
      gstDetail: this.fb.array<FormGroup>([])
    });

    this.gstRowForm = this.createGstRowGroup();
  }

  private createGstRowGroup(row: Partial<CompanyGstDetailItem> & { stateName?: string } = {}): FormGroup {
    return this.fb.group({
      id: [row.id ?? null],
      address1: [row.address1 ?? '', [Validators.required]],
      address2: [row.address2 ?? ''],
      stateId: [row.stateId || row.state?.id || null, [Validators.required]],
      stateName: [row.state?.nameCode || row.stateName || ''],
      gstNo: [row.gstNo ?? '', [Validators.pattern(GST_REGEX)]]
    });
  }

  private hydrateFromNavigation(): void {
    const info = this.navigationInfo;
    const isView = !!info['viewOnly'] || this.route.snapshot.queryParamMap.get('viewOnly') === 'true';
    this.isReadOnly.set(isView);

    if (typeof info['returnUrl'] === 'string' && info['returnUrl']) {
      this.returnUrl = info['returnUrl'];
    }

    const initialValue =
      (info['initialValue'] as CompanyRecord | undefined) ||
      (info['row'] as CompanyRecord | undefined) ||
      null;
    const paramId = this.route.snapshot.paramMap.get('id') || this.route.snapshot.queryParamMap.get('id');

    this.companyId = initialValue?.id || paramId || null;
    this.addEditType = this.companyId ? 'Update' : 'Save';

    if (this.companyId) {
      if (initialValue && Object.keys(initialValue).length > 1) {
        this.initialDetailData = initialValue;
        this.patchForm(initialValue);
      }
      this.loadCompanyDetail(this.companyId, initialValue);
      return;
    }

    if (isView) {
      this.companyForm.disable({ emitEvent: false });
    }
  }

  private loadCompanyDetail(id: string, fallback: CompanyRecord | null): void {
    this.adminService
      .getCompanyDetail(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const raw = res?.data;
          const record =
            raw && typeof raw === 'object' && 'data' in raw && raw.data && !Array.isArray(raw.data)
              ? raw.data
              : (raw as CompanyRecord | undefined);
          const resolved = record && Object.keys(record).length > 0 ? record : fallback;
          if (resolved) {
            this.initialDetailData = resolved;
            this.patchForm(resolved);
          }
          this.cdr.markForCheck();
        },
        error: () => {
          if (fallback) {
            this.initialDetailData = fallback;
            this.patchForm(fallback);
          }
          this.cdr.markForCheck();
        }
      });
  }

  private patchForm(data: CompanyRecord): void {
    const stateId = data.stateId || data.state?.id || null;
    const cityId = data.cityId || data.city?.id || null;
    const postalCodeId = data.postalCodeId || data.postalCode?.id || null;

    this.selectedStateOption = stateId
      ? { id: stateId, nameCode: data.state?.nameCode || data.state?.name || '', stateCode: data.state?.stateCode }
      : null;
    this.selectedCityOption = cityId ? { id: cityId, name: data.city?.name || '' } : null;
    this.selectedPostalCodeOption = postalCodeId
      ? { id: postalCodeId, areaId: postalCodeId, code: data.postalCode?.code || '' }
      : null;

    this.cityPayload = this.buildCityPayload(stateId);
    this.postalCodePayload = this.buildPostalCodePayload(cityId);

    this.companyForm.patchValue(
      {
        name: data.name || '',
        legalName: data.legalName || '',
        phone: data.phone || '',
        countryId: data.countryId || data.country?.id || null,
        email: data.email || '',
        address1: data.address1 || '',
        address2: data.address2 || '',
        stateId,
        cityId,
        postalCodeId,
        panNo: data.panNo || '',
        tanNo: data.tanNo || '',
        CIN: data.CIN || ''
      },
      { emitEvent: false }
    );

    this.gstDetailArray.clear();
    this.gstRowStateOptions = {};

    if (Array.isArray(data.gstDetail)) {
      data.gstDetail.forEach((row, index) => {
        const rowStateId = row.stateId || row.state?.id || '';
        const rowStateName = row.state?.nameCode || '';
        if (rowStateId) {
          this.gstRowStateOptions[index] = {
            id: rowStateId,
            nameCode: rowStateName,
            stateCode: row.state?.stateCode
          };
        }
        this.gstDetailArray.push(
          this.createGstRowGroup({ ...row, stateId: rowStateId, stateName: rowStateName })
        );
      });
    }

    this.resetGstRowForm();
    this.syncGstTableRows();

    if (this.isReadOnly()) {
      this.companyForm.disable({ emitEvent: false });
    }
    this.cdr.markForCheck();
  }

  private buildCityPayload(stateId: string | null): Record<string, unknown> {
    return { filters: stateId ? { stateId } : {}, sortBy: 'name', sortOrder: 'asc' };
  }

  private buildPostalCodePayload(cityId: string | null): Record<string, unknown> {
    return { filters: cityId ? { cityId } : {}, include: { area: { orderBy: { code: 'asc' } } }, sortBy: '' };
  }

  private applyGstPrefix(): void {
    const pan = String(this.companyForm.get('panNo')?.value || '').trim().toUpperCase();
    const stateCode = String(this.gstFormStateOption?.stateCode || '').trim();
    const gstCtrl = this.gstRowForm.get('gstNo');
    if (!gstCtrl || pan.length < 10 || !stateCode) return;

    const prefix = `${stateCode}${pan}`;
    const current = String(gstCtrl.value || '').trim().toUpperCase();
    if (current.length === 15) return;
    if (!current || current.length <= prefix.length) {
      gstCtrl.setValue(prefix, { emitEvent: false });
    }
  }

  onFirstLetterUpperInput(controlName: string, event: Event): void {
    const input = event.target as HTMLInputElement | null;
    if (!input?.value) return;
    const next = input.value.charAt(0).toUpperCase() + input.value.slice(1);
    if (next !== input.value) {
      input.value = next;
      this.companyForm.get(controlName)?.setValue(next, { emitEvent: false });
    }
  }

  onUppercaseInput(targetForm: FormGroup, controlName: string, event: Event, alphanumericOnly = false): void {
    const input = event.target as HTMLInputElement | null;
    if (!input) return;
    let next = input.value.toUpperCase();
    if (alphanumericOnly) {
      next = next.replace(/[^A-Z0-9]/g, '');
    }
    if (next !== input.value) {
      input.value = next;
    }
    targetForm.get(controlName)?.setValue(next);
  }

  onStateSelect(option: LookupOption | null): void {
    this.selectedStateOption = option;
    const stateId = option?.id || null;
    this.selectedCityOption = null;
    this.selectedPostalCodeOption = null;
    this.companyForm.patchValue({ stateId, cityId: null, postalCodeId: null }, { emitEvent: false });
    this.cityPayload = this.buildCityPayload(stateId);
    this.postalCodePayload = this.buildPostalCodePayload(null);
    this.cdr.markForCheck();
  }

  onCitySelect(option: LookupOption | null): void {
    this.selectedCityOption = option;
    const cityId = option?.id || null;
    this.selectedPostalCodeOption = null;
    this.companyForm.patchValue({ cityId, postalCodeId: null }, { emitEvent: false });
    this.postalCodePayload = this.buildPostalCodePayload(cityId);
    this.cdr.markForCheck();
  }

  onPostalCodeSelect(option: LookupOption | null): void {
    this.selectedPostalCodeOption = option;
    this.companyForm.get('postalCodeId')?.setValue(option?.id || null, { emitEvent: false });
  }

  // ── GST Details Tabular Actions ─────────────────────────────────────────────

  onGstStateSelect(option: LookupOption | null): void {
    this.gstFormStateOption = option;
    this.gstRowForm.patchValue(
      {
        stateId: option?.id || null,
        stateName: option?.nameCode || ''
      },
      { emitEvent: false }
    );
    this.applyGstPrefix();
  }

  saveGstRow(): void {
    if (this.isReadOnly()) return;
    this.gstRowForm.markAllAsTouched();
    if (this.gstRowForm.invalid) {
      this.cdr.markForCheck();
      return;
    }

    const editIdx = this.editingGstIndex();
    if (editIdx === null && this.gstDetailArray.length >= MAX_GST_ROWS) {
      this.utilityService.showWarn(
        this.t('common.gstDetailsMaxRowsReached', 'Maximum {max} GST detail rows allowed.', { max: MAX_GST_ROWS })
      );
      return;
    }

    const raw = this.gstRowForm.getRawValue();
    const gstNo = String(raw.gstNo || '').trim().toUpperCase();

    if (gstNo) {
      const duplicate = this.gstDetailArray.controls.some((ctrl, i) => {
        if (i === editIdx) return false;
        return String(ctrl.get('gstNo')?.value || '').trim().toUpperCase() === gstNo;
      });
      if (duplicate) {
        this.utilityService.showWarn(this.t('errorMessages.duplicateGstNo', 'Duplicate GST No is not allowed.'));
        return;
      }
    }

    const rowPayload = {
      ...raw,
      gstNo,
      stateName: this.gstFormStateOption?.nameCode || raw.stateName || ''
    };

    if (editIdx !== null && editIdx >= 0 && editIdx < this.gstDetailArray.length) {
      this.gstDetailArray.at(editIdx).patchValue(rowPayload, { emitEvent: false });
      if (this.gstFormStateOption) {
        this.gstRowStateOptions[editIdx] = this.gstFormStateOption;
      }
    } else {
      const nextIdx = this.gstDetailArray.length;
      this.gstDetailArray.push(this.createGstRowGroup(rowPayload));
      if (this.gstFormStateOption) {
        this.gstRowStateOptions[nextIdx] = this.gstFormStateOption;
      }
    }

    this.resetGstRowForm();
    this.syncGstTableRows();
  }

  editGstRow(origIdx: number): void {
    if (this.isReadOnly()) return;
    const val = this.gstDetailArray.at(origIdx).getRawValue();
    this.gstFormStateOption =
      this.gstRowStateOptions[origIdx] ||
      (val.stateId ? { id: val.stateId, nameCode: val.stateName } : null);
    this.gstRowForm.reset(val, { emitEvent: false });
    this.editingGstIndex.set(origIdx);
    this.showGstForm.set(true);
    this.cdr.markForCheck();
  }

  deleteGstRow(origIdx: number): void {
    if (this.isReadOnly()) return;
    if (this.editingGstIndex() === origIdx) {
      this.resetGstRowForm();
    } else if (this.editingGstIndex() !== null && this.editingGstIndex()! > origIdx) {
      this.editingGstIndex.update((idx) => (idx !== null ? idx - 1 : null));
    }

    const reindexed: Record<number, LookupOption> = {};
    this.gstDetailArray.controls.forEach((_, i) => {
      if (i < origIdx && this.gstRowStateOptions[i]) reindexed[i] = this.gstRowStateOptions[i];
      else if (i > origIdx && this.gstRowStateOptions[i]) reindexed[i - 1] = this.gstRowStateOptions[i];
    });
    this.gstRowStateOptions = reindexed;
    this.gstDetailArray.removeAt(origIdx);
    this.syncGstTableRows();
  }

  resetGstRowForm(): void {
    this.editingGstIndex.set(null);
    this.gstFormStateOption = null;
    this.gstRowForm.reset({ id: null, address1: '', address2: '', stateId: null, stateName: '', gstNo: '' });
  }

  private syncGstTableRows(): void {
    this.gstTableRows.set(
      this.gstDetailArray.controls.map((ctrl, i) => {
        const val = ctrl.getRawValue();
        return {
          address1: val.address1 || '',
          address2: val.address2 || '',
          stateName: this.gstRowStateOptions[i]?.nameCode || val.stateName || '',
          gstNo: val.gstNo || ''
        };
      })
    );
    this.cdr.markForCheck();
  }

  // ── Submit / Reset / Cancel ─────────────────────────────────────────────────

  hasError(form: FormGroup, controlName: string, errorKey?: string): boolean {
    const ctrl = form.get(controlName);
    if (!ctrl) return false;
    return errorKey
      ? ctrl.hasError(errorKey) && (ctrl.touched || ctrl.dirty)
      : ctrl.invalid && (ctrl.touched || ctrl.dirty);
  }

  onSubmit(): void {
    if (this.isReadOnly() || this.isSubmitting()) return;

    this.companyForm.markAllAsTouched();
    if (this.companyForm.invalid) {
      this.utilityService.showWarn(this.t('errorMessages.fillRequiredFields', 'Please fill all required fields'));
      this.cdr.markForCheck();
      return;
    }

    const payload = this.buildSubmitPayload();
    this.isSubmitting.set(true);

    const request$ = this.companyId
      ? this.adminService.updateCompany(this.companyId, payload)
      : this.adminService.addCompany(payload);

    request$.pipe(takeUntil(this.destroy$)).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.utilityService.showSuccess(
          this.companyId
            ? this.t('common.companyUpdatedSuccess', 'Company updated successfully.')
            : this.t('common.companySavedSuccess', 'Company created successfully.')
        );
        this.onCancel();
      },
      error: () => {
        this.isSubmitting.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  private buildSubmitPayload(): CompanyFormPayload {
    const raw = this.companyForm.getRawValue();
    const gstDetail: CompanyGstDetailItem[] = this.gstDetailArray.controls.map((ctrl) => {
      const row = ctrl.getRawValue();
      const addr2 = String(row.address2 || '').trim();
      const gstNo = String(row.gstNo || '').trim().toUpperCase();
      return {
        ...(row.id ? { id: row.id } : {}),
        address1: String(row.address1 || '').trim(),
        ...(addr2 ? { address2: addr2 } : {}),
        stateId: row.stateId,
        ...(gstNo ? { gstNo } : {})
      };
    });

    const addr2 = String(raw.address2 || '').trim();
    const panNo = String(raw.panNo || '').trim().toUpperCase();
    const tanNo = String(raw.tanNo || '').trim().toUpperCase();
    const cin = String(raw.CIN || '').trim().toUpperCase();

    return {
      ...(this.companyId ? { id: this.companyId } : {}),
      name: String(raw.name || '').trim(),
      legalName: String(raw.legalName || '').trim(),
      phone: String(raw.phone || '').trim(),
      ...(raw.countryId ? { countryId: raw.countryId } : {}),
      email: String(raw.email || '').trim(),
      address1: String(raw.address1 || '').trim(),
      ...(addr2 ? { address2: addr2 } : this.companyId ? { address2: '' } : {}),
      stateId: raw.stateId,
      cityId: raw.cityId,
      postalCodeId: raw.postalCodeId,
      ...(panNo ? { panNo } : {}),
      ...(tanNo ? { tanNo } : {}),
      ...(cin ? { CIN: cin } : {}),
      ...(gstDetail.length > 0 || this.companyId ? { gstDetail } : {})
    };
  }

  onReset(): void {
    if (this.isReadOnly()) return;
    if (this.companyId && this.initialDetailData) {
      this.patchForm(this.initialDetailData);
      this.utilityService.showInfo(this.t('common.formReset', 'Form reset to loaded data.'));
      return;
    }

    this.companyForm.reset({
      name: '',
      legalName: '',
      phone: '',
      countryId: null,
      email: '',
      address1: '',
      address2: '',
      stateId: null,
      cityId: null,
      postalCodeId: null,
      panNo: '',
      tanNo: '',
      CIN: ''
    });
    this.gstDetailArray.clear();
    this.gstRowStateOptions = {};
    this.resetGstRowForm();
    this.selectedStateOption = null;
    this.selectedCityOption = null;
    this.selectedPostalCodeOption = null;
    this.cityPayload = this.buildCityPayload(null);
    this.postalCodePayload = this.buildPostalCodePayload(null);
    this.syncGstTableRows();
    this.utilityService.showInfo(this.t('common.formCleared', 'Form cleared.'));
  }

  onCancel(): void {
    this.router.navigateByUrl(this.returnUrl);
  }
}
