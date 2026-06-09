import { TranslationService } from '@/core/i18n/translation.service';
import { Component, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { ConfirmationService } from 'primeng/api';
import { Router } from '@angular/router';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators, FormArray, AbstractControl, ValidationErrors, ReactiveFormsModule } from '@angular/forms';
import type { ValidatorFn } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { TooltipModule } from 'primeng/tooltip';
import { CheckboxModule } from 'primeng/checkbox';

@Component({
  selector: 'app-service-network-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DropdownModule,
    InputTextModule,
    ButtonModule,
    ConfirmDialogModule,
    UiLabelPipe,
    TooltipModule,
    CheckboxModule
  ],
  providers: [ConfirmationService, UiLabelPipe],
  templateUrl: './service-network-form.component.html',
  styleUrl: './service-network-form.component.scss'
})

export class ServiceNetworkFormComponent implements OnInit {
  selectedTransportModeIdForNewLeg: string = '';
  public initialValue: any = null;
  form!: FormGroup;
  geoTypeOptions: any[] = [];
  fromGeoNameOptions: any[] = [];
  toGeoNameOptions: any[] = [];
  serviceOptions: any[] = [];
  subServiceOptions: any[] = [];
  transportModeOptions: any[] = [];
  routeOptions: any[] = [];
  private commonFunctionService = inject(CommonFunctionService);
  private confirmationService = inject(ConfirmationService);
  private translationService = inject(TranslationService);
  viewOnly = false;

  newLegForm: FormGroup;

  geoTypeEndpoints: { [key: string]: { endpoint: string; optionLabel: (item: any) => string; optionValue: string; payload: any } } = {
    'State': {
      endpoint: 'state/search-state',
      optionLabel: (item: any) => `${item.code} - ${item.name}`,
      optionValue: 'name',
      payload: { sortBy: 'nameCode', sortOrder: 'asc' }
    },
    'City': {
      endpoint: 'city/search-city',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: { sortBy: 'name', sortOrder: 'asc' }
    },
    'District': {
      endpoint: 'district/search-district',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: { sortBy: 'name', sortOrder: 'asc' }
    },
    'Country': {
      endpoint: 'country/search-country',
      optionLabel: (item: any) => `${item.code} - ${item.name}`,
      optionValue: 'name',
      payload: { sortBy: 'nameCode', sortOrder: 'asc' }
    },
    'ShipPoint': {
      endpoint: 'shipPoint/search-shipPoint',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: {}
    }
  };

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private utilityService: UtilityService,
    private router: Router
  ) {
    this.newLegForm = this.fb.group({
      routeId: [null, Validators.required],
      from: [{ value: '', disabled: true }, Validators.required],
      to: [{ value: '', disabled: true }, Validators.required],
      mode: [null, Validators.required],
      transitTime: [{ value: '', disabled: true }, [Validators.required, Validators.min(0)]],
      googleKm: [{ value: '', disabled: true }]
    });
  }

  get networkArray(): FormArray {
    return this.form.get('network') as FormArray;
  }

  ngOnInit() {
    // Prefill for edit/view mode
    this.initialValue = (window.history.state && window.history.state.initialValue) ? window.history.state.initialValue : null;
    this.viewOnly = !!(window.history.state && window.history.state.viewOnly);

    // Listen for routeId changes in the new leg form to auto-populate fields
    this.newLegForm.get('routeId')?.valueChanges.subscribe((routeId: any) => {
      const selectedRoute = this.routeOptions.find((opt: any) => opt.value === routeId);
      if (selectedRoute && selectedRoute.data) {
        this.newLegForm.patchValue({
          from: selectedRoute.data.fromGeoName || '',
          to: selectedRoute.data.toGeoName || '',
          mode: selectedRoute.data.transportMode?.codeValue || '',
          transitTime: selectedRoute.data.t_hrs || '',
          googleKm: selectedRoute.data.googleKm ?? ''
        }, { emitEvent: false });
        this.selectedTransportModeIdForNewLeg = selectedRoute.data.transportModeId;
      } else {
        this.newLegForm.patchValue({ from: '', to: '', mode: '', transitTime: '', googleKm: '' }, { emitEvent: false });
        this.selectedTransportModeIdForNewLeg = '';
      }
    });

    this.form = this.fb.group({
      name: [{ value: '', disabled: this.viewOnly }, Validators.required],
      geoType: [{ value: null, disabled: this.viewOnly }, Validators.required],
      fromGeoName: [{ value: null, disabled: this.viewOnly }, Validators.required],
      toGeoName: [{ value: null, disabled: this.viewOnly }, Validators.required],
      serviceId: [{ value: null, disabled: this.viewOnly }, Validators.required],
      subServiceId: [{ value: null, disabled: this.viewOnly }, Validators.required],
      pickupAndDelivery: [{ value: false, disabled: this.viewOnly }],
      network: this.fb.array([])
    }, { validators: [this.geoNamesNotSameValidator()] });

    // ... (rest of ngOnInit stays same, just API calls don't have uiLabel)

    if (this.initialValue) {
      this.form.patchValue({
        name: this.initialValue.name || '',
        geoType: this.initialValue.geoType || null,
        fromGeoName: this.initialValue.fromGeoName || null,
        toGeoName: this.initialValue.toGeoName || null,
        serviceId: this.initialValue.serviceId || null,
        subServiceId: this.initialValue.subServiceId || null,
        pickupAndDelivery: this.initialValue.pickupAndDelivery || false
      });

      if (this.initialValue.geoType && this.geoTypeEndpoints[this.initialValue.geoType]) {
        const config = this.geoTypeEndpoints[this.initialValue.geoType];
        this.http.post<any>(
          environment.baseUrls.api + config.endpoint,
          {...config.payload, filters: { name: { in: [this.initialValue.fromGeoName, this.initialValue.toGeoName] } }}
        ).subscribe(res => {
          const arr = res?.data?.data || [];
          this.fromGeoNameOptions = arr.map((item: any) => ({ label: config.optionLabel(item), value: item[config.optionValue] }));
          this.toGeoNameOptions = [...this.fromGeoNameOptions];
          this.cdr.markForCheck();
        });
      }

      if (this.initialValue.serviceId) {
        this.http.post<any>(
          environment.baseUrls.api + 'subService/search-subService',
          {
            filters: {
              serviceMasterId: {
                equals: this.initialValue.serviceId
              }
            },
            sortBy: 'name',
            sortOrder: 'asc'
          }
        ).subscribe(res => {
          const arr = res?.data?.data || [];
          this.subServiceOptions = arr.map((item: any) => ({ label: item.name, value: item.id }));
          this.cdr.markForCheck();
        });
      }

      if (Array.isArray(this.initialValue.network) && this.initialValue.network.length > 0) {
        const arr = this.form.get('network') as FormArray;
        this.initialValue.network.forEach((leg: any) => {
          arr.push(this.fb.group({
            routeId: [leg.routeId, Validators.required],
            from: [leg.from, Validators.required],
            to: [leg.to, Validators.required],
            mode: [leg.mode, Validators.required],
            transitTime: [leg.transitTime || 0, [Validators.required, Validators.min(0)]],
            googleKm: [leg.googleKm || 0]
          }));
        });
      }
    }

    this.form.get('fromGeoName')?.valueChanges.subscribe(() => this.updateNetworkName());
    this.form.get('toGeoName')?.valueChanges.subscribe(() => this.updateNetworkName());
    this.form.get('serviceId')?.valueChanges.subscribe(() => this.updateNetworkName());
    this.form.get('subServiceId')?.valueChanges.subscribe(() => this.updateNetworkName());

    // Load dropdown options (API calls - no uiLabel)
    this.http.post<any>(
      environment.baseUrls.api + 'quick/search-generalCode',
      { filters: { codeType: 'Geo' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe(res => {
      this.geoTypeOptions = res?.data?.data?.map((item: any) => ({ label: item.codeValue, value: item.codeValue }));
      this.cdr.markForCheck();
    });

    this.http.post<any>(
      environment.baseUrls.api + 'service/search-service',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe(res => {
      this.serviceOptions = res?.data?.data?.map((item: any) => ({ label: item.nameCode, value: item.id }));
      this.cdr.markForCheck();
    });

    this.routeOptions = [];
    this.subServiceOptions = [];

    this.form.get('geoType')?.valueChanges.subscribe((geoType: string) => {
      this.fromGeoNameOptions = [];
      this.toGeoNameOptions = [];
      if (geoType && this.geoTypeEndpoints[geoType]) {
        const config = this.geoTypeEndpoints[geoType];
        this.http.post<any>(
          environment.baseUrls.api + config.endpoint,
          config.payload
        ).subscribe(res => {
          const arr = res?.data?.data || [];
          this.fromGeoNameOptions = arr.map((item: any) => ({ label: config.optionLabel(item), value: item[config.optionValue] }));
          this.toGeoNameOptions = [...this.fromGeoNameOptions];
          this.cdr.markForCheck();
        });
      }
    });

    this.form.get('serviceId')?.valueChanges.subscribe((serviceId: string) => {
      this.subServiceOptions = [];
      if (serviceId) {
        this.http.post<any>(
          environment.baseUrls.api + 'subService/search-subService',
          {
            filters: {
              serviceMasterId: {
                equals: serviceId
              }
            },
            sortBy: 'name',
            sortOrder: 'asc'
          }
        ).subscribe(res => {
          const arr = res?.data?.data || [];
          this.subServiceOptions = arr.map((item: any) => ({ label: item.name, value: item.id }));
          this.cdr.markForCheck();
        });
      }
    });

    this.http.post<any>(
      environment.baseUrls.api + 'transportRoute/search-transport',
      { sortBy: 'name', sortOrder: 'asc', include: { transportMode: true } }
    ).subscribe(res => {
      const arr = res?.data?.data || [];
      this.routeOptions = arr.map((item: any) => ({ label: item.name, value: item.id, data: item }));
      const modeMap: { [key: string]: string } = {};
      arr.forEach((item: any) => {
        if (item.transportModeId && item.transportMode && item.transportMode.codeValue) {
          modeMap[item.transportModeId] = item.transportMode.codeValue;
        }
      });
      this.transportModeOptions = Object.entries(modeMap).map(([value, label]) => ({ value, label }));
      this.cdr.markForCheck();
    });
  }

  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.form.updateValueAndValidity();
      return;
    }

    const networkLegs = this.networkArray.controls.map(ctrl => {
      const routeId = ctrl.get('routeId')?.value;
      const selectedRoute = this.routeOptions.find(opt => opt.value === routeId);
      return {
        routeId: routeId,
        from: ctrl.get('from')?.value,
        to: ctrl.get('to')?.value,
        mode: ctrl.get('mode')?.value,
        transitTime: ctrl.get('transitTime')?.value,
        googleKm: ctrl.get('googleKm')?.value || 0
      };
    });

    const payload = {
      name: this.form.get('name')?.value,
      geoType: this.form.get('geoType')?.value,
      fromGeoName: this.form.get('fromGeoName')?.value,
      toGeoName: this.form.get('toGeoName')?.value,
      serviceId: this.form.get('serviceId')?.value,
      subServiceId: this.form.get('subServiceId')?.value,
      pickupAndDelivery: this.form.get('pickupAndDelivery')?.value,
      totalDistance: this.totalDistance,
      network: networkLegs
    };

    const initialValue = (window.history.state && window.history.state.initialValue) ? window.history.state.initialValue : null;
    if (initialValue && initialValue.id) {
      this.http.put<any>(
        environment.baseUrls.api + 'serviceNetwork/update-serviceNetwork/' + initialValue.id,
        payload,
        { headers: { id: initialValue.id } }
      ).subscribe({
        next: (res: any) => {
          // ✅ API response as-is
          this.utilityService.showSuccess(res?.data?.message || res?.message || 'Service network updated successfully.');
          this.router.navigate(['/master/network/service-network']);
        },
        error: (err: any) => {
          // ✅ API error as-is
          this.utilityService.showError(err?.error?.message || err?.message);
        }
      });
    } else {
      this.http.post<any>(environment.baseUrls.api + 'serviceNetwork/add-serviceNetwork', payload).subscribe({
        next: (res: any) => {
          // ✅ API response as-is
          this.utilityService.showSuccess(res?.data?.message || res?.message || 'Service network saved successfully.');
          this.router.navigate(['/master/network/service-network']);
        },
        error: (err: any) => {
          // ✅ API error as-is
          this.utilityService.showError(err?.error?.message || err?.message);
        }
      });
    }
  }

  geoNamesNotSameValidator(): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const fromGeoName = group.get('fromGeoName')?.value;
      const toGeoName = group.get('toGeoName')?.value;
      if (fromGeoName && toGeoName && fromGeoName === toGeoName) {
        return { geoNamesSame: true };
      }
      return null;
    };
  }

  addNetworkLeg() {
    const legGroup = this.fb.group({
      routeId: [{ value: null, disabled: this.viewOnly }, Validators.required],
      from: [{ value: '', disabled: true }, Validators.required],
      to: [{ value: '', disabled: true }, Validators.required],
      mode: [{ value: null, disabled: this.viewOnly }, Validators.required],
      transitTime: [{ value: '', disabled: true }, [Validators.required, Validators.min(0)]]
    });
    if (this.viewOnly) {
      this.form.disable({ emitEvent: false });
      this.newLegForm.disable({ emitEvent: false });
    }

    legGroup.get('routeId')?.valueChanges.subscribe((routeId: string | null) => {
      const selectedRoute = this.routeOptions.find(opt => opt.value === routeId);
      if (selectedRoute && selectedRoute.data) {
        legGroup.patchValue({
          from: selectedRoute.data.fromGeoName || null,
          to: selectedRoute.data.toGeoName || null,
          mode: selectedRoute.data.transportMode?.codeValue || null,
          transitTime: selectedRoute.data.t_hrs || null
        }, { emitEvent: false });
      } else {
        legGroup.patchValue({ from: null, to: null, mode: null, transitTime: null }, { emitEvent: false });
      }
    });
    this.networkArray.push(legGroup);
  }

  removeNetworkLeg(index: number) {
    const arr = this.networkArray;
    const rowsToDelete = arr.length - index;

    const messageTemplate = rowsToDelete > 1
      ? this.translationService.translate('dialogs.deleteRowAndBelow', `Deleting this row will also delete ${rowsToDelete - 1} row(s) below. Are you sure?`)
      : this.translationService.translate('dialogs.deleteRowConfirmation', 'Are you sure you want to delete this row?');

    const headerText = this.translationService.translate('dialogs.deleteConfirmation', 'Delete Confirmation');

    this.confirmationService.confirm({
      message: messageTemplate,
      header: headerText,
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        while (arr.length > index) {
          arr.removeAt(index);
        }
        this.form.updateValueAndValidity();
      }
    });
  }

  updateNetworkName() {
    const from = this.form.get('fromGeoName')?.value || '';
    const to = this.form.get('toGeoName')?.value || '';
    const serviceId = this.form.get('serviceId')?.value;
    const subServiceId = this.form.get('subServiceId')?.value;

    const serviceLabel = this.serviceOptions.find(opt => opt.value === serviceId)?.label || '';
    const subServiceLabel = this.subServiceOptions.find(opt => opt.value === subServiceId)?.label || '';

    let name = '';
    if (from && to) {
      name = `${from} to ${to}`;
      if (serviceLabel) {
        name += ` - ${serviceLabel}`;
      }
      if (subServiceLabel) {
        name += `-${subServiceLabel}`;
      }
    }
    this.form.get('name')?.setValue(name, { emitEvent: false });
  }

  addLegFromInput() {
    if (this.newLegForm.invalid) {
      this.newLegForm.markAllAsTouched();
      return;
    }

    const selectedRoute = this.routeOptions.find(opt => opt.value === this.newLegForm.get('routeId')?.value);
    const newLeg = {
      routeId: this.newLegForm.get('routeId')?.value,
      routeLabel: selectedRoute ? selectedRoute.label : '',
      from: this.newLegForm.get('from')?.value,
      to: this.newLegForm.get('to')?.value,
      mode: this.newLegForm.get('mode')?.value || '',
      transitTime: this.newLegForm.get('transitTime')?.value || 0,
      googleKm: this.newLegForm.get('googleKm')?.value || 0
    };

    if (this.networkArray.length === 0) {
      const mainFrom = this.form.get('fromGeoName')?.value;
      if (mainFrom && newLeg.from && mainFrom !== newLeg.from) {
        this.utilityService.showSuccess(
          this.translationService.translate('errorMessages.fromPointShouldBeSame', 'From point should be same')
        );
        return;
      }
    } else {
      const prevLeg = this.networkArray.at(this.networkArray.length - 1);
      const prevTo = prevLeg.get('to')?.value;
      if (prevTo && newLeg.from && prevTo !== newLeg.from) {
        this.utilityService.showSuccess(
          this.translationService.translate('errorMessages.newLegMustStartFromPreviousTo', 'Each new leg must start from the previous leg\'s To location')
        );
        return;
      }
    }

    this.networkArray.push(this.fb.group({
      routeId: [newLeg.routeId, Validators.required],
      routeLabel: [newLeg.routeLabel],
      from: [newLeg.from, Validators.required],
      to: [newLeg.to, Validators.required],
      mode: [newLeg.mode, Validators.required],
      transitTime: [newLeg.transitTime || 0, [Validators.required, Validators.min(0)]],
      googleKm: [newLeg.googleKm || 0]
    }));
    this.networkArray.markAsTouched();
    this.form.updateValueAndValidity();
    this.newLegForm.reset({}, { emitEvent: false });
  }

  getRouteLabel(routeId: any): string {
    const found = this.routeOptions.find((opt: any) => opt.value === routeId);
    if (found) return found.label;
    const leg = this.networkArray.controls.find(ctrl => ctrl.get('routeId')?.value === routeId);
    return leg ? leg.get('routeLabel')?.value : '';
  }

  getModeLabel(mode: any): string {
    const route = this.routeOptions.find(opt => opt.data && opt.data.transportModeId === mode);
    if (route && route.data && route.data.transportMode && route.data.transportMode.codeValue) {
      return route.data.transportMode.codeValue;
    }
    return '';
  }

  goBack() {
    this.router.navigate(['master/network/service-network']);
  }

  onCancel() {
    this.goBack();
  }

  onReset() {
    this.form.reset();
    this.newLegForm.reset();
    (this.form.get('network') as FormArray).clear();
    this.form.markAsPristine();
    this.form.markAsUntouched();
    this.form.updateValueAndValidity();
  }

  // Typeahead handlers remain same (no uiLabel in API calls)
  onFilterFromGeoName(event: { filter: string }) {
    const geoType = this.form.get('geoType')?.value;
    if (!geoType || !this.geoTypeEndpoints[geoType]) return;
    const config = this.geoTypeEndpoints[geoType];
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrls.api + config.endpoint,
      event.filter,
      config.optionValue,
      config.payload
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.fromGeoNameOptions = arr.map((item: any) => ({
        label: config.optionLabel(item),
        value: item[config.optionValue]
      }));
      this.cdr.markForCheck();
    });
  }

  onFilterToGeoName(event: { filter: string }) {
    const geoType = this.form.get('geoType')?.value;
    if (!geoType || !this.geoTypeEndpoints[geoType]) return;
    const config = this.geoTypeEndpoints[geoType];
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrls.api + config.endpoint,
      event.filter,
      config.optionValue,
      config.payload
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.toGeoNameOptions = arr.map((item: any) => ({
        label: config.optionLabel(item),
        value: item[config.optionValue]
      }));
      this.cdr.markForCheck();
    });
  }

  onFilterService(event: { filter: string }) {
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrls.api + 'service/search-service',
      event.filter,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.serviceOptions = arr.map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
      this.cdr.markForCheck();
    });
  }

  onFilterSubService(event: { filter: string }) {
    const serviceId = this.form.get('serviceId')?.value;
    if (!serviceId) return;
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrls.api + 'subService/search-subService',
      event.filter,
      'name',
      {
        filters: { serviceMasterId: { equals: serviceId } },
        sortBy: 'name',
        sortOrder: 'asc'
      }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.subServiceOptions = arr.map((item: any) => ({
        label: item.name,
        value: item.id
      }));
      this.cdr.markForCheck();
    });
  }

  onFilterRoute(event: { filter: string }) {
    let startsWithValue = '';
    if (this.networkArray.length === 0) {
      startsWithValue = this.form.get('fromGeoName')?.value || '';
    } else {
      const lastLeg = this.networkArray.at(this.networkArray.length - 1);
      startsWithValue = lastLeg.get('to')?.value || '';
    }
    const payload = {
      page: 1,
      filters: { name: { startsWith: startsWithValue } },
      sortBy: 'name',
      sortOrder: 'asc',
      include: { transportMode: true }
    };
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrls.api + 'transportRoute/search-transport',
      event.filter,
      'name',
      payload
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.routeOptions = arr.map((item: any) => ({
        label: item.name,
        value: item.id,
        data: item
      }));
      this.cdr.markForCheck();
    });
  }

  isRouteNetworkValid(form: FormGroup): boolean {
    const network = form.get('network')?.value;
    const fromGeoName = form.get('fromGeoName')?.value;
    const toGeoName = form.get('toGeoName')?.value;

    if (this.form.invalid) {
      return false;
    }
    if (!network || network.length === 0) {
      return true;
    }

    if (fromGeoName !== network[0].from) {
      return false;
    }

    const lastIndex = network.length - 1;
    if (toGeoName !== network[lastIndex].to) {
      return false;
    }

    for (let i = 0; i < network.length - 1; i++) {
      if (network[i].to !== network[i + 1].from) {
        return false;
      }
    }
    return true;
  }

  isFormInvalid(): boolean {
    return !this.isRouteNetworkValid(this.form);
  }

  get totalDistance(): number {
    return this.networkArray.controls.reduce((sum, ctrl) => {
      return sum + (Number(ctrl.get('googleKm')?.value) || 0);
    }, 0);
  }
}


