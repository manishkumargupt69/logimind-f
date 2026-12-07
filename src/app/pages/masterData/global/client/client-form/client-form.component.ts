import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  OnInit,
  inject
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { merge } from 'rxjs';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { CITY_ENDPOINTS, STATE_ENDPOINTS } from '@/apiEndPoint';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { MobileCountryInputComponent } from '@/shared/components/mobile-country-input/mobile-country-input.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { GlobalService } from '../../global.service';
import { RoleMenuMappingComponent } from '../../role-menu-mapping/role-menu-mapping.component';

@Component({
  selector: 'app-client-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    LazyDropdownComponent,
    MobileCountryInputComponent,
    RoleMenuMappingComponent
  ],
  templateUrl: './client-form.component.html',
  styleUrl: './client-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ClientFormComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly globalService = inject(GlobalService);
  private readonly utilityService = inject(UtilityService);
  private readonly commonFunctionService = inject(CommonFunctionService);
  private readonly destroyRef = inject(DestroyRef);

  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  readonly stateEndpoint = STATE_ENDPOINTS.GET_ALL;
  readonly cityEndpoint = CITY_ENDPOINTS.GET_ALL;

  form!: FormGroup;
  clientId: string | null = null;
  returnUrl = '/masterData/global/client';
  addEditType: 'Save' | 'Update' = 'Save';
  isAddMode = true;
  isReadOnly = false;
  submitting = false;
  loadingDetail = false;

  initialValue: any = {};
  selectedStateOption: any = null;
  selectedCityOption: any = null;

  showRoleDialog = false;
  clientRolePayload: { roleId?: string | number | null; components?: unknown[] } | null = null;
  private roleDialogClosingByAction = false;
  private isProgrammaticCountryPatch = false;
  private pendingExitAfterSave = true;
  private readonly navigationInfo: { initialValue?: any; returnUrl?: string; viewOnly?: boolean };

  constructor() {
    const navigation = this.router.getCurrentNavigation();
    this.navigationInfo = (navigation?.extras?.info as { initialValue?: any; returnUrl?: string; viewOnly?: boolean }) || {};
  }

  get selectedClientAdminRoleId(): string | number | null {
    console.log('client role id : ', this.clientRolePayload?.roleId, 'initital value ', this.initialValue?.clientAdminRoleId)
    return this.clientRolePayload?.roleId ?? this.initialValue?.clientAdminRoleId ?? null;
  }

  private get isSuperAdminClient(): boolean {
    return this.commonFunctionService.getCurrentUserClientId() === 1000;
  }

  get statePayload(): any {
    const countryId = this.form?.get('countryId')?.value;
    return {
      ...(countryId ? { filters: { countryId } } : {}),
      sortBy: 'nameCode',
      sortOrder: 'asc',
      select: { id: true, nameCode: true, stateCode: true }
    };
  }

  get cityPayload(): any {
    const stateId = this.form?.get('stateId')?.value;
    return {
      filters: stateId ? { stateId } : {},
      sortBy: 'name',
      sortOrder: 'asc'
    };
  }

  ngOnInit(): void {
    this.initializeForm();
    this.setupFieldListeners();

    const info = this.navigationInfo;
    const state = window.history.state || {};
    const queryParams = this.route.snapshot.queryParams || {};

    const navInitialValue = info?.initialValue || state?.initialValue || state?.row || {};
    const resolvedId = navInitialValue?.id || queryParams['id'] || null;

    this.initialValue = navInitialValue;
    this.returnUrl = info?.returnUrl || state?.returnUrl || this.returnUrl;
    this.isReadOnly = !!info?.viewOnly || !!state?.viewOnly || queryParams['viewOnly'] === 'true';

    if (resolvedId) {
      this.clientId = String(resolvedId);
      this.addEditType = 'Update';
      this.isAddMode = false;
      this.loadClientDetail(navInitialValue);
    }

    if (this.isReadOnly) {
      this.form.disable({ emitEvent: false });
    }
  }

  private initializeForm(): void {
    this.form = this.fb.group({
      name: ['', [Validators.required]],
      displayName: ['', [Validators.required]],
      countryId: [null, [Validators.required]],
      mobile: ['', [Validators.required]],
      email: ['', [Validators.required, Validators.email]],
      employeeCount: [null, [Validators.pattern('^[0-9]+$'), Validators.min(0)]],
      address1: ['', [Validators.required]],
      address2: [''],
      stateId: [null, [Validators.required]],
      cityId: [null, [Validators.required]],
      panNo: [
        '',
        [
          Validators.required,
          Validators.minLength(10),
          Validators.maxLength(10),
          Validators.pattern('^[A-Z]{5}[0-9]{4}[A-Z]{1}$')
        ]
      ],
      gstNo: [
        '',
        [
          Validators.required,
          Validators.pattern('^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$')
        ]
      ],
      tanNo: ['', [Validators.pattern('^[A-Z]{4}[0-9]{5}[A-Z]{1}$')]]
    });
  }

  private setupFieldListeners(): void {
    const stateControl = this.form.get('stateId');
    const panControl = this.form.get('panNo');
    if (stateControl && panControl) {
      merge(stateControl.valueChanges, panControl.valueChanges)
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe(() => {
          if (this.isProgrammaticCountryPatch) {
            return;
          }
          this.syncGstPrefix();
        });
    }

    this.form
      .get('countryId')
      ?.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if (this.isProgrammaticCountryPatch) {
          return;
        }
        this.form.patchValue({ stateId: null, cityId: null }, { emitEvent: false });
        this.selectedStateOption = null;
        this.selectedCityOption = null;
        this.cdr.markForCheck();
      });
  }

  private loadClientDetail(fallbackValue: any): void {
    if (!this.clientId) {
      return;
    }

    this.loadingDetail = true;
    this.cdr.markForCheck();

    this.globalService
      .getClientDetail(this.clientId, {
        include: {
          state: { select: { id: true, nameCode: true, stateCode: true, countryId: true } },
          city: { select: { id: true, name: true, stateId: true } }
        }
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response: any) => {
          const detail = response?.data?.data || response?.data || fallbackValue;
          this.initialValue = { ...fallbackValue, ...detail };
          this.populateForm(this.initialValue);
          this.loadingDetail = false;
          this.cdr.markForCheck();
        },
        error: () => {
          this.loadingDetail = false;
          this.utilityService.showError(
            this.t('errorMessages.failedToLoadClientDetails', 'Failed to load client details.')
          );
          if (fallbackValue && Object.keys(fallbackValue).length > 0) {
            this.populateForm(fallbackValue);
          }
          this.cdr.markForCheck();
        }
      });
  }

  private populateForm(data: any): void {
    if (!data) {
      return;
    }

    const stateId = data.stateId ?? data.state?.id ?? null;
    const cityId = data.cityId ?? data.city?.id ?? null;

    this.selectedStateOption = data.state
      ? {
        id: stateId,
        nameCode: data.state.nameCode || data.state.name || '',
        stateCode: data.state.stateCode || ''
      }
      : null;

    this.selectedCityOption = data.city
      ? {
        id: cityId,
        name: data.city.name || ''
      }
      : null;

    this.isProgrammaticCountryPatch = true;
    try {
      this.form.patchValue({
        name: data.name ?? '',
        displayName: data.displayName ?? '',
        countryId: data.countryId ?? data.state?.countryId ?? null,
        mobile: data.mobile ?? '',
        email: data.email ?? '',
        employeeCount: data.employeeCount ?? null,
        address1: data.address1 ?? '',
        address2: data.address2 ?? '',
        stateId,
        cityId,
        panNo: data.panNo ?? '',
        gstNo: data.gstNo ?? '',
        tanNo: data.tanNo ?? ''
      });
    } finally {
      this.isProgrammaticCountryPatch = false;
    }

    if (this.isReadOnly) {
      this.form.disable({ emitEvent: false });
    }

    this.cdr.markForCheck();
  }

  onStateSelected(option: any): void {
    this.selectedStateOption = option || null;
    if (!this.isProgrammaticCountryPatch) {
      this.form.get('cityId')?.setValue(null, { emitEvent: false });
      this.selectedCityOption = null;
      this.syncGstPrefix();
    }
    this.cdr.markForCheck();
  }

  onStateValueChange(value: any): void {
    const control = this.form.get('stateId');
    if (control && control.value !== value) {
      control.setValue(value, { emitEvent: false });
      control.markAsDirty();
    }
    if (!value) {
      this.selectedStateOption = null;
      this.form.get('cityId')?.setValue(null, { emitEvent: false });
      this.selectedCityOption = null;
    }
    this.cdr.markForCheck();
  }

  onCitySelected(option: any): void {
    this.selectedCityOption = option || null;
    this.cdr.markForCheck();
  }

  onCityValueChange(value: any): void {
    const control = this.form.get('cityId');
    if (control && control.value !== value) {
      control.setValue(value, { emitEvent: false });
      control.markAsDirty();
    }
    if (!value) {
      this.selectedCityOption = null;
    }
    this.cdr.markForCheck();
  }

  onFirstLetterUpperInput(controlName: string, event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const control = this.form.get(controlName);
    if (!input || !control) {
      return;
    }

    const raw = input.value;
    const transformed = raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : '';
    if (input.value !== transformed) {
      input.value = transformed;
    }
    if (control.value !== transformed) {
      control.setValue(transformed, { emitEvent: false });
    }
  }

  onAlphaNumericUppercaseInput(controlName: 'panNo' | 'gstNo' | 'tanNo', event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const control = this.form.get(controlName);
    if (!input || !control) {
      return;
    }

    const sanitized = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '');

    if (controlName === 'gstNo') {
      const prefix = this.getGstPrefix();
      if (prefix) {
        const currentValue = String(control.value || '').toUpperCase();
        const suffix = sanitized.startsWith(prefix)
          ? sanitized.slice(prefix.length, prefix.length + 3)
          : currentValue.startsWith(prefix)
            ? currentValue.slice(prefix.length, prefix.length + 3)
            : '';
        const lockedValue = `${prefix}${suffix}`;
        input.value = lockedValue;
        control.setValue(lockedValue);
        return;
      }
    }

    input.value = sanitized;
    if (control.value !== sanitized) {
      control.setValue(sanitized);
    }
  }

  private getGstPrefix(): string {
    const stateCode = this.selectedStateOption?.stateCode || '';
    const panNo = String(this.form?.get('panNo')?.value || '').toUpperCase();
    if (!stateCode || panNo.length < 10) {
      return '';
    }
    return `${stateCode}${panNo.substring(0, 10)}`;
  }

  private syncGstPrefix(): void {
    const prefix = this.getGstPrefix();
    const gstControl = this.form?.get('gstNo');
    if (!prefix || !gstControl) {
      return;
    }

    const currentGst = String(gstControl.value || '');
    const suffix = currentGst.slice(prefix.length).toUpperCase().slice(-3);
    const corrected = `${prefix}${suffix}`;
    if (currentGst !== corrected) {
      gstControl.setValue(corrected, { emitEvent: false });
    }
  }

  onSubmit(exitAfterSave = true): void {
    if (this.isReadOnly || this.submitting) {
      return;
    }

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.cdr.markForCheck();
      return;
    }

    if (this.isSuperAdminClient && !this.clientRolePayload) {
      this.pendingExitAfterSave = exitAfterSave;
      this.showRoleDialog = true;
      this.cdr.markForCheck();
      return;
    }

    this.submitting = true;
    const payload = this.buildSubmitPayload();
    this.form.disable({ emitEvent: false });
    this.cdr.markForCheck();

    const request$ =
      this.addEditType === 'Save'
        ? this.globalService.addClient(payload)
        : this.globalService.updateClient(this.clientId as string, payload);

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.submitting = false;
        this.utilityService.showSuccess(
          this.addEditType === 'Save'
            ? this.t('info.clientCreated', 'Client created successfully.')
            : this.t('info.clientUpdated', 'Client updated successfully.')
        );
        if (!this.isAddMode || exitAfterSave) {
          this.router.navigateByUrl(this.returnUrl);
          return;
        }
        this.form.enable({ emitEvent: false });
        this.onReset();
        this.cdr.markForCheck();
      },
      error: () => {
        this.submitting = false;
        this.form.enable({ emitEvent: false });
        this.cdr.markForCheck();
      }
    });
  }

  private buildSubmitPayload(): Record<string, any> {
    const raw = this.form.getRawValue();
    const payload: Record<string, any> = {};

    Object.entries(raw).forEach(([key, value]) => {
      if (
        value === null ||
        value === undefined ||
        value === '' ||
        (Array.isArray(value) && value.length === 0)
      ) {
        return;
      }

      if (key === 'employeeCount') {
        payload[key] = Number(value);
        return;
      }

      payload[key] = typeof value === 'string' ? value.trim() : value;
    });

    if (this.isSuperAdminClient && this.clientRolePayload) {
      payload['components'] = this.clientRolePayload.components;
    }

    return payload;
  }

  onRoleDialogConfirm(payload: { roleId?: string | number | null; components?: unknown[] }): void {
    this.roleDialogClosingByAction = true;
    this.clientRolePayload = payload;
    this.showRoleDialog = false;
    this.submitting = false;
    this.cdr.markForCheck();
    this.onSubmit(this.pendingExitAfterSave);
  }

  onRoleDialogCancel(): void {
    this.roleDialogClosingByAction = true;
    this.showRoleDialog = false;
    this.submitting = false;
    this.form?.enable({ emitEvent: false });
    this.cdr.markForCheck();
  }

  onRoleDialogHide(): void {
    const closingByAction = this.roleDialogClosingByAction;
    this.roleDialogClosingByAction = false;
    if (closingByAction) {
      return;
    }
    this.onRoleDialogCancel();
  }

  onReset(): void {
    if (this.isReadOnly) {
      return;
    }
    if (this.clientId && this.initialValue && Object.keys(this.initialValue).length > 0) {
      this.populateForm(this.initialValue);
    } else {
      this.form.reset();
      this.selectedStateOption = null;
      this.selectedCityOption = null;
      this.clientRolePayload = null;
    }
    this.cdr.markForCheck();
  }

  onCancel(): void {
    this.router.navigateByUrl(this.returnUrl);
  }
}
