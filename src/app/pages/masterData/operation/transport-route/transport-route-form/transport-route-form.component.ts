import { CommonFunctionService } from 'src/app/shared/services/common-function.service';
import { Component, OnInit, ChangeDetectorRef, Input, Output, EventEmitter, } from '@angular/core';
import { Router } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { DropdownModule } from 'primeng/dropdown';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CalendarModule } from 'primeng/calendar';
import { CardModule } from 'primeng/card';
import { FormsModule } from '@angular/forms';
import { TooltipModule } from 'primeng/tooltip';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Button } from "primeng/button";
import { UtilityService } from 'src/app/layout/service/utility.service';
import { ButtonModule } from 'primeng/button';
import { environment } from 'src/environment/environment';
import { TransportRouteService, TransportRoutePayload } from './transport-route-form-service';

@Component({
  selector: 'app-transport-route-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DropdownModule, ButtonModule, InputTextModule, InputNumberModule, CalendarModule, CardModule, FormsModule, TableModule, TooltipModule, Button],
  templateUrl: './transport-route-form.component.html',
  styleUrl: './transport-route-form.component.scss'
})

export class TransportRouteFormComponent implements OnInit {
  @Input() model: any = null;
  @Input() mode: 'add' | 'edit' | 'view' = 'add';
  @Output() close = new EventEmitter<void>();

  userHrsModel: number = 0;
  private isInitialEditPatchDone = false;

  fromShipPointLatLng: { lat: number; lng: number } = { lat: 0, lng: 0 };
  toShipPointLatLng: { lat: number; lng: number } = { lat: 0, lng: 0 };

  onUserHoursChange(event: any) {
    let inputHours = event?.value ?? 0;
    if (isNaN(inputHours) || inputHours == null) inputHours = 0;
    let currentDays = this.form.get('user_days')?.value ?? 0;
    let newDays = currentDays;
    let newHours = inputHours;
    if (inputHours >= 24) {
      newDays = currentDays + Math.floor(inputHours / 24);
      newHours = inputHours % 24;
    }
    const currentHours = this.form.get('user_hrs')?.value;
    if (currentDays !== newDays || currentHours !== newHours) {
      this.form.get('user_days')?.setValue(newDays, { emitEvent: false });
      this.form.get('user_hrs')?.setValue(newHours, { emitEvent: false });
      this.userHrsModel = newHours;
      this.cdr.detectChanges();
      setTimeout(() => {
        const inputEl = document.querySelector('input[formcontrolname="user_hrs"]') as HTMLInputElement;
        if (inputEl) inputEl.blur();
      }, 0);
    }
  }

  onReset() {
    if (this.form) this.form.reset();
    if (this.cardForm) this.cardForm.reset();
    if (this.cardEntries) this.cardEntries = [];
    if (this.fromGeoNameOptions) this.fromGeoNameOptions = [];
    if (this.toGeoNameOptions) this.toGeoNameOptions = [];
    if (this.cardToGeoNameOptions) this.cardToGeoNameOptions = [];
    if (this.cdr) this.cdr.markForCheck();
    this.setCardFormFromField();
  }

  get minUserTime(): number {
    const googleDays = this.form?.get('t_days')?.value ?? 0;
    const googleHours = this.form?.get('t_hrs')?.value ?? 0;
    const googleTotalHours = (googleDays * 24) + googleHours;
    return Math.floor(googleTotalHours * 0.9);
  }

  get maxUserTime(): number {
    const googleDays = this.form?.get('t_days')?.value ?? 0;
    const googleHours = this.form?.get('t_hrs')?.value ?? 0;
    const googleTotalHours = (googleDays * 24) + googleHours;
    return Math.ceil(googleTotalHours * 1.1);
  }

  isMobile: boolean = false;

  openAddRouteDialog() {
    // TODO: Implement dialog logic for adding a route
  }

  ngDoCheck() {
    if (this.form) {
      const routeName = this.routeNameDisplay;
      if (this.form.get('name')?.value !== routeName) {
        this.form.get('name')?.setValue(routeName);
      }
    }
  }

  get submitLabel(): string {
    return this.mode === 'edit' ? 'Update' : 'Save';
  }

  isFormValidForSubmission(): boolean {
    return !!this.form && this.form.valid;
  }

  from: string = '';
  to: string = '';
  distance: number | null = null;
  cardForm!: FormGroup;
  cardEntries: Array<{ from: string; to: string; distance: number | null }> = [];

  get isViewMode(): boolean {
    return this.mode === 'view';
  }

  addCardEntry() {
    const isFirstEntry = this.cardEntries.length === 0;
    if (!isFirstEntry && this.cardForm.value.from === this.form.get('fromGeoName')?.value) {
      this.cardForm.get('from')?.setErrors({ reservedFrom: true });
    }
    if (this.cardForm.value.to === this.form.get('toGeoName')?.value) {
      this.cardForm.get('to')?.setErrors({ reservedTo: true });
    }
    if (this.cardForm.value.to === this.form.get('fromGeoName')?.value || this.cardForm.value.to === this.form.get('toGeoName')?.value) {
      this.cardForm.get('to')?.setErrors({ reservedTo: true });
    }
    const duplicateTo = this.cardEntries.some(e => e.to === this.cardForm.value.to);
    if (duplicateTo && this.cardForm.value.to !== this.form.get('toGeoName')?.value) {
      this.cardForm.get('to')?.setErrors({ duplicate: true });
    }
    if (this.cardForm.valid) {
      const newEntry = {
        from: this.cardForm.value.from,
        to: this.cardForm.value.to,
        distance: this.cardForm.value.distance
      };
      let userEntries = [...this.cardEntries];
      const totalDistance = this.form.get('googleKm')?.value || 0;
      if (userEntries.length > 0 && userEntries[userEntries.length - 1].to === this.form.get('toGeoName')?.value) {
        userEntries = userEntries.slice(0, -1);
      }
      userEntries = [...userEntries, newEntry];
      const usedDistance = userEntries.reduce((sum, e) => sum + (e.distance || 0), 0);
      const lastTo = userEntries.length > 0 ? userEntries[userEntries.length - 1].to : this.form.get('fromGeoName')?.value;
      let autoRow = null;
      if (lastTo !== this.form.get('toGeoName')?.value && lastTo !== this.form.get('fromGeoName')?.value) {
        autoRow = {
          from: lastTo,
          to: this.form.get('toGeoName')?.value,
          distance: Math.max(totalDistance - usedDistance, 0)
        };
      }
      this.cardEntries = autoRow ? [...userEntries, autoRow] : [...userEntries];

      this.cardForm.reset();
      this.setCardFormFromField();
      if (this.cardEntries.length === 0) {
        this.cardForm.get('from')?.setValue(this.form.get('fromGeoName')?.value);
      } else {
        const lastUserEntry = this.cardEntries.length > 1 && autoRow ? this.cardEntries[this.cardEntries.length - 2] : this.cardEntries[this.cardEntries.length - 1];
        this.cardForm.get('from')?.setValue(lastUserEntry.to);
      }
      this.cdr.detectChanges();
    } else {
      this.cardForm.markAllAsTouched();
    }
  }

  form!: FormGroup;
  geoTypeOptions: { label: string; value: string }[] = [];
  fromGeoNameOptions: { label: string; value: string; data?: any }[] = [];
  toGeoNameOptions: { label: string; value: string; data?: any }[] = [];
  cardToGeoNameOptions: { label: string; value: string }[] = [];
  cardGeoType: string = '';

  // Per-geo-type search config: which endpoint to hit and how to shape the option label/value.
  geoTypeEndpoints: { [key: string]: { endpoint: string; optionLabel: (item: any) => string; optionValue: string; payload: any } } = {
    'State': { endpoint: 'state/search-state', optionLabel: (item: any) => `${item.code} - ${item.name}`, optionValue: 'name', payload: {} },
    'City': { endpoint: 'city/search-city', optionLabel: (item: any) => item.name, optionValue: 'name', payload: {} },
    'District': { endpoint: 'district/search-district', optionLabel: (item: any) => item.name, optionValue: 'name', payload: {} },
    'Country': { endpoint: 'country/search-country', optionLabel: (item: any) => `${item.code} - ${item.name}`, optionValue: 'name', payload: {} },
    'Suburb': { endpoint: 'Suburb/search-Suburb', optionLabel: (item: any) => item.name, optionValue: 'name', payload: {} },
    'Subzone': { endpoint: 'subzone/search-subZone', optionLabel: (item: any) => item.name, optionValue: 'name', payload: {} },
    'Zone': { endpoint: 'zone/search-zone', optionLabel: (item: any) => item.name, optionValue: 'name', payload: {} },
    'Region': { endpoint: 'region/search-region', optionLabel: (item: any) => item.name, optionValue: 'name', payload: {} },
    'Postalcode': { endpoint: 'postalCode/search-postalCode', optionLabel: (item: any) => item.code, optionValue: 'code', payload: {} },
    'ShipPoint': { endpoint: 'shipPoint/search-shipPoint', optionLabel: (item: any) => item.name, optionValue: 'name', payload: {} }
  };

  transportModes: any[] = [];

  private ensureOptionPresent<T extends { label: string; value: string }>(
    options: T[],
    selectedValue: string | null | undefined,
    fallbackLabel?: string
  ): T[] {
    if (!selectedValue) return options;
    if (options.some(o => o.value === selectedValue)) return options;
    const label = fallbackLabel ?? selectedValue;
    return [{ label, value: selectedValue } as T, ...options];
  }

  private patchEditModelOnce(): void {
    if (!this.model || this.isInitialEditPatchDone) return;

    const fromLat = this.model?.fromGoogleLoc?.latitude ?? this.model?.fromLatitude ?? null;
    const fromLng = this.model?.fromGoogleLoc?.longitude ?? this.model?.fromLongitude ?? null;
    const toLat = this.model?.toGoogleLoc?.latitude ?? this.model?.toLatitude ?? null;
    const toLng = this.model?.toGoogleLoc?.longitude ?? this.model?.toLongitude ?? null;

    this.form.patchValue(
      {
        name: this.model.name ?? null,
        fromGeoName: this.model.fromGeoName ?? null,
        toGeoName: this.model.toGeoName ?? null,
        transportMode: this.model.transportMode?.id || this.model.transportModeId || this.model.transportMode || null,
        fromLatitude: fromLat,
        fromLongitude: fromLng,
        toLatitude: toLat,
        toLongitude: toLng,
        googleKm: this.model.googleKm ?? null,
        routeKm: this.model.routeKm ?? null,
        t_days: this.model.t_days ?? null,
        t_hrs: this.model.t_hrs ?? null,
        user_days: this.model.user_days ?? null,
        user_hrs: this.model.user_hrs ?? null
      },
      { emitEvent: false }
    );

    this.userHrsModel = this.form.get('user_hrs')?.value ?? 0;

    if (this.model.via) {
      this.cardEntries = this.model.via.map((v: any) => ({
        from: v.from,
        to: v.to,
        distance: v.kilometers
      }));
    }

    this.isInitialEditPatchDone = true;
    setTimeout(() => this.setCardFormFromField(), 0);
  }

  public utilityService: UtilityService;
  constructor(
    private cdr: ChangeDetectorRef,
    private transportRouteService: TransportRouteService,
    private router: Router,
    private _utilityService: UtilityService,
    private commonFunctionService: CommonFunctionService
  ) {
    this.utilityService = _utilityService;
  }

  // Typeahead and sorting for Geo Type dropdown
  onGeoTypeDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrls.api + 'quick/search-generalCode',
      searchTerm,
      'codeValue',
      { filters: { codeType: 'Geo' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      const next = arr.map((s: any) => ({ label: s.codeValue, value: s.id }));
      this.geoTypeOptions = this.ensureOptionPresent(next, this.form.get('geoType')?.value);
    });
  }

  onFromGeonameChange(event: any) {
    const selected = this.fromGeoNameOptions.find(opt => opt.value === event.value);
    const fromGeoName = selected?.value;
    if (!fromGeoName) return;
    if (selected?.data) {
      this.fromShipPointLatLng = {
        lat: selected.data.latitude,
        lng: selected.data.longitude
      };
    }
    if (this.fromShipPointLatLng?.lat == null || this.fromShipPointLatLng?.lng == null) {
      this.transportRouteService.getLocation<any>(fromGeoName).subscribe((res: any) => {
        const loc = res?.data?.location;
        if (loc) {
          this.form.patchValue({ fromLatitude: loc.lat, fromLongitude: loc.lng });
        }
      });
    } else {
      this.form.patchValue({ fromLatitude: this.fromShipPointLatLng?.lat ?? null, fromLongitude: this.fromShipPointLatLng?.lng ?? null });
    }
    this.triggerKilometerApi();
  }

  onToGeonameChange(event: any) {
    const selected = this.toGeoNameOptions.find(opt => opt.value === event.value);
    const toGeoName = selected?.value;
    if (!toGeoName) return;
    if (selected?.data) {
      this.toShipPointLatLng = {
        lat: selected.data.latitude,
        lng: selected.data.longitude
      };
    }
    if (this.toShipPointLatLng?.lat == null || this.toShipPointLatLng?.lng == null) {
      this.transportRouteService.getLocation<any>(toGeoName).subscribe((res: any) => {
        const loc = res?.data?.location;
        if (loc) {
          this.form.patchValue({ toLatitude: loc.lat, toLongitude: loc.lng });
        }
      });
    } else {
      this.form.patchValue({ toLatitude: this.toShipPointLatLng?.lat ?? null, toLongitude: this.toShipPointLatLng?.lng ?? null });
    }
    this.triggerKilometerApi();
  }

  onFromGeoNameDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const geoTypeId = this.form.get('geoType')?.value;
    const geoTypeLabel = this.geoTypeOptions.find((g: any) => g.value === geoTypeId)?.label;
    if (!geoTypeLabel || !this.geoTypeEndpoints[geoTypeLabel]) return;
    const config = this.geoTypeEndpoints[geoTypeLabel];
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrls.api + config.endpoint,
      searchTerm,
      config.optionValue,
      { ...config.payload, sortBy: config.optionValue, sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      const next = arr.map((item: any) => ({ label: config.optionLabel(item), value: item[config.optionValue], data: item }));
      this.fromGeoNameOptions = this.ensureOptionPresent(next, this.form.get('fromGeoName')?.value);
    });
  }

  onToGeoNameDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const geoTypeId = this.form.get('geoType')?.value;
    const geoTypeLabel = this.geoTypeOptions.find((g: any) => g.value === geoTypeId)?.label;
    if (!geoTypeLabel || !this.geoTypeEndpoints[geoTypeLabel]) return;
    const config = this.geoTypeEndpoints[geoTypeLabel];
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrls.api + config.endpoint,
      searchTerm,
      config.optionValue,
      { ...config.payload, sortBy: config.optionValue, sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      const next = arr.map((item: any) => ({ label: config.optionLabel(item), value: item[config.optionValue], data: item }));
      this.toGeoNameOptions = this.ensureOptionPresent(next, this.form.get('toGeoName')?.value);
    });
  }

  triggerKilometerApi = () => {
    const fromLat = this.form.get('fromLatitude')?.value;
    const fromLng = this.form.get('fromLongitude')?.value;
    const toLat = this.form.get('toLatitude')?.value;
    const toLng = this.form.get('toLongitude')?.value;
    const modeId = this.form.get('transportMode')?.value;
    const modeObj = this.transportModes.find((m: any) => m.value === modeId);
    const modeLabel = modeObj ? modeObj.label : '';
    if (fromLat != null && fromLng != null && toLat != null && toLng != null && modeLabel) {
      this.transportRouteService.getKilometer<any>(`${fromLat},${fromLng}`, `${toLat},${toLng}`, modeLabel).subscribe((res: any) => {
        const data = res?.data;
        const patch: any = {};
        if (data?.distance) {
          if (this.form.get('googleKm')?.value !== data.distance.kilometers) {
            patch.googleKm = data.distance.kilometers || null;
          }
        }
        if (data?.duration) {
          const seconds = data.duration.value || 0;
          const totalHours = Math.floor(seconds / 3600);
          const days = Math.floor(totalHours / 24);
          const hours = totalHours % 24;
          if (this.form.get('t_days')?.value !== days) patch.t_days = days;
          if (this.form.get('t_hrs')?.value !== hours) patch.t_hrs = hours;
        }
        if (Object.keys(patch).length > 0) {
          this.form.patchValue(patch, { emitEvent: false });
        }
      });
    }
  };

  ngOnInit() {
    this.form = new FormBuilder().group({
      name: ['', [Validators.required]],
      geoType: [null, [Validators.required]],
      fromGeoName: ['', [Validators.required]],
      toGeoName: ['', [Validators.required]],
      transportMode: [null, [Validators.required]],
      fromLatitude: [null],
      fromLongitude: [null],
      toLatitude: [null],
      toLongitude: [null],
      googleKm: [null, [Validators.required, Validators.min(0)]],
      routeKm: [null, [Validators.required, Validators.min(0)]],
      t_days: [null, [Validators.min(0)]],
      t_hrs: [null, [Validators.min(0)]],
      user_days: [null, [Validators.min(0)]],
      user_hrs: [null, [Validators.min(0)]],
    }, {
      validators: [
        geoNamesNotSameValidator(),
        routeDistanceWithin10PercentValidator(),
        userTimeWithinRangeValidator(),
        atLeastOneRequiredValidator(['t_days', 't_hrs'], 'googleTimeRequired'),
        atLeastOneRequiredValidator(['user_days', 'user_hrs'], 'userTimeRequired'),
      ]
    });

    this.userHrsModel = this.form?.get('user_hrs')?.value ?? 0;

    function userTimeWithinRangeValidator(): ValidatorFn {
      return (group: AbstractControl): ValidationErrors | null => {
        const googleDays = group.get('t_days')?.value ?? 0;
        const googleHours = group.get('t_hrs')?.value ?? 0;
        const googleTotalHours = (googleDays * 24) + googleHours;
        const userDays = group.get('user_days')?.value ?? 0;
        const userHours = group.get('user_hrs')?.value ?? 0;
        const userTotalHours = (userDays * 24) + userHours;
        if (googleTotalHours === 0) return null;
        const min = Math.floor(googleTotalHours * 0.9);
        const max = Math.ceil(googleTotalHours * 1.1);
        if (userTotalHours > max) return { userDaysOutOfRange: true };
        if (userTotalHours < min) return { userHoursOutOfRange: true };
        return null;
      };
    }

    this.cardForm = new FormBuilder().group({
      from: ['', Validators.required],
      to: ['', Validators.required],
      distance: [null, [Validators.required, this.distanceLimitValidator()]]
    }, { validators: fromToNotSameValidator() });

    // NOTE: the old duplicate "Card geo type watcher" block that subscribed to a
    // non-existent `GeoType` (capital G) control has been removed — it never fired
    // because the actual control is `geoType`, and the real geo-name loading logic
    // below already does the same job correctly.

    this.form.get('transportMode')?.valueChanges.subscribe(() => {
      this.triggerKilometerApi();
    });

    // Fetch geoType options
    this.transportRouteService.searchQuickCode<any>('Geo').subscribe((res: any) => {
      if (res?.data?.data) {
        this.geoTypeOptions = res.data.data.map((item: any) => ({ label: item.codeValue, value: item.id }));
        if (this.model) {
          let geoTypeId = this.model.geoType?.id || this.model.geoTypeId;
          if (!geoTypeId && this.model.geoType?.codeValue && Array.isArray(this.geoTypeOptions)) {
            const found = this.geoTypeOptions.find(opt => opt.label === this.model.geoType.codeValue);
            geoTypeId = found ? found.value : undefined;
          }
          if (!geoTypeId && typeof this.model.geoType === 'string') {
            geoTypeId = this.model.geoType;
          }
          this.form.get('geoType')?.setValue(geoTypeId, { emitEvent: true });
          this.patchEditModelOnce();
        }
      }
    });

    // Fetch transport modes
    this.transportRouteService.searchQuickCode<any>('TransportMode').subscribe((res: any) => {
      if (res?.data?.data) {
        this.transportModes = res.data.data.map((item: any) => ({ label: item.codeValue, value: item.id }));
        this.cdr.markForCheck();
        if (this.model && this.model.transportMode) {
          let modeId = null;
          if (typeof this.model.transportMode === 'object' && this.model.transportMode.codeValue) {
            const found = this.transportModes.find(opt => opt.label === this.model.transportMode.codeValue);
            modeId = found ? found.value : null;
          } else if (this.model.transportMode.id) {
            modeId = this.model.transportMode.id;
          } else {
            modeId = this.model.transportMode;
          }
          this.form.patchValue({ transportMode: modeId });
        }
      }
    });

    // Watch for changes in geoType to load geo names
    this.form.get('geoType')?.valueChanges.subscribe((geoTypeId: string) => {
      const selectedGeoType = this.geoTypeOptions.find((opt: { label: string; value: string }) => opt.value === geoTypeId)?.label;
      if (selectedGeoType && this.geoTypeEndpoints[selectedGeoType]) {
        const config = this.geoTypeEndpoints[selectedGeoType];
        this.transportRouteService.searchGeo<any>(config.endpoint, { ...config.payload, sortBy: config.optionValue, sortOrder: 'asc' }).subscribe((res: any) => {
          if (res?.data && Array.isArray(res.data.data)) {
            this.fromGeoNameOptions = res.data.data.map((item: any) => ({
              label: config.optionLabel(item),
              value: item[config.optionValue],
              data: item
            }));
            this.toGeoNameOptions = [...this.fromGeoNameOptions];
            if (this.model) {
              this.fromGeoNameOptions = this.ensureOptionPresent(this.fromGeoNameOptions, this.model.fromGeoName);
              this.toGeoNameOptions = this.ensureOptionPresent(this.toGeoNameOptions, this.model.toGeoName);
              this.cardToGeoNameOptions = [...this.toGeoNameOptions];
            }
            if (this.model && this.model.fromGeoName) {
              const fromOption = this.fromGeoNameOptions.find(opt => opt.value === this.model.fromGeoName);
              this.form.patchValue({ fromGeoName: fromOption ? fromOption.value : this.model.fromGeoName });
            }
            if (this.model && this.model.toGeoName) {
              const toOption = this.toGeoNameOptions.find(opt => opt.value === this.model.toGeoName);
              this.form.patchValue({ toGeoName: toOption ? toOption.value : this.model.toGeoName });
            }
          }
        });
      } else {
        this.fromGeoNameOptions = [];
        this.toGeoNameOptions = [];
      }
    });

    this.cardForm.get('from')?.setValue(this.form.get('fromGeoName')?.value);
    this.form.get('fromGeoName')?.valueChanges.subscribe((fromGeoName: string) => {
      if (this.cardEntries.length === 0) {
        this.cardForm.get('from')?.setValue(fromGeoName);
      }
    });
    this.setCardFormFromField();
  }

  onCancel() {
    this.utilityService.showInfo('Action cancelled.');
    this.close.emit();
  }

  onSubmit() {
    if (this.form.valid) {
      const viaEntries = this.cardTableData
        .filter(e => (e.distance ?? 0) > 0)
        .map(e => ({ from: e.from, to: e.to, kilometers: e.distance ?? 0 }));

      const payload: TransportRoutePayload = {
        name: this.routeNameDisplay,
        fromGeoName: this.form.get('fromGeoName')?.value,
        fromGoogleLoc: {
          latitude: this.form.get('fromLatitude')?.value,
          longitude: this.form.get('fromLongitude')?.value
        },
        toGeoName: this.form.get('toGeoName')?.value,
        toGoogleLoc: {
          latitude: this.form.get('toLatitude')?.value,
          longitude: this.form.get('toLongitude')?.value
        },
        transportModeId: this.form.get('transportMode')?.value,
        googleKm: this.form.get('googleKm')?.value,
        routeKm: this.form.get('routeKm')?.value,
        t_hrs: this.form.get('t_hrs')?.value,
        t_days: this.form.get('t_days')?.value,
        geoTypeId: this.form.get('geoType')?.value,
        user_days: this.form.get('user_days')?.value,
        user_hrs: this.form.get('user_hrs')?.value
      };
      if (viaEntries.length > 0) {
        payload.via = viaEntries;
      }

      if (this.mode === 'edit' && this.model && this.model.id) {
        this.transportRouteService.updateTransportRoute(this.model.id, payload).subscribe(() => {
          this.utilityService.showSuccess('Transport route updated successfully.');
          this.close.emit();
        });
      } else {
        this.transportRouteService.addTransportRoute(payload).subscribe(() => {
          this.utilityService.showSuccess('Transport route saved successfully.');
          this.close.emit();
        });
      }
    } else {
      this.form.markAllAsTouched();
    }
  }

  get routeNameDisplay(): string {
    const fromGeo = this.form.get('fromGeoName')?.value;
    const toGeo = this.form.get('toGeoName')?.value;
    const modeId = this.form.get('transportMode')?.value;
    const modeObj = this.transportModes.find((m: any) => m.value === modeId);
    const modeLabel = modeObj ? modeObj.label : '';
    if (fromGeo && toGeo) {
      let route = `${fromGeo} to ${toGeo}`;
      if (modeLabel) {
        route += ` – ${modeLabel}`;
      }
      if (this.cardEntries.length > 1) {
        const manualEntries = this.cardEntries.slice(0, -1);
        const viaPoints = manualEntries.map(seg => seg.to).filter((v, i, arr) => arr.indexOf(v) === i);
        if (viaPoints.length > 0) {
          route += ' via ' + viaPoints.join(', ');
        }
      }
      return route;
    }
    return '';
  }

  get cardTableData() {
    if (this.cardEntries.length === 0) return [];
    const totalDistance = this.form.get('googleKm')?.value || 0;
    const usedDistance = this.cardEntries.reduce((sum, e) => sum + (e.distance || 0), 0);
    const lastTo = this.cardEntries[this.cardEntries.length - 1].to;
    if (lastTo === this.form.get('toGeoName')?.value || lastTo === this.form.get('fromGeoName')?.value) {
      return [...this.cardEntries];
    }
    const remainingDistance = Math.max(totalDistance - usedDistance, 0);
    const autoRow = {
      from: lastTo,
      to: this.form.get('toGeoName')?.value,
      distance: remainingDistance
    };
    return [...this.cardEntries, autoRow];
  }

  deleteCardEntry(index: number) {
    if (index < 0 || index >= this.cardEntries.length) return;
    const deletedFrom = this.cardEntries[index].from;
    this.cardEntries.splice(index, 1);
    if (this.cardEntries.length < 2) {
      this.cardEntries = [];
    } else if (index < this.cardEntries.length) {
      this.cardEntries[index].from = deletedFrom;
    }
    this.setCardFormFromField();
    this.cdr.detectChanges();
  }

  setCardFormFromField() {
    if (this.cardEntries.length > 0) {
      this.cardForm.get('from')?.setValue(this.cardEntries[this.cardEntries.length - 1].from);
    } else {
      this.cardForm.get('from')?.setValue(this.form.get('fromGeoName')?.value);
    }
    this.cdr.detectChanges();
  }

  distanceLimitValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      const googleKm = this.form?.get('googleKm')?.value;
      if (value == null || value === '') return null;
      if (value <= 0) return { distanceZero: true };
      let lastEntryDistance = 0;
      if (this.cardEntries && this.cardEntries.length > 0) {
        const lastUserIndex = this.cardEntries.length > 1 && this.cardEntries[this.cardEntries.length - 1].to === this.form.get('toGeoName')?.value
          ? this.cardEntries.length - 2
          : this.cardEntries.length - 1;
        if (lastUserIndex >= 0) {
          lastEntryDistance = this.cardEntries[lastUserIndex].distance || 0;
        }
      }
      if (googleKm != null && (lastEntryDistance + value > googleKm)) {
        return { distanceSumExceedsGoogle: true };
      }
      if (googleKm != null && value > googleKm) return { distanceExceedsGoogle: true };
      return null;
    };
  }
}

export function fromToNotSameValidator(): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const from = group.get('from')?.value;
    const to = group.get('to')?.value;
    if (from && to && from === to) {
      return { fromToSame: true };
    }
    return null;
  };
}

export function geoNamesNotSameValidator(): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const fromGeoName = group.get('fromGeoName')?.value;
    const toGeoName = group.get('toGeoName')?.value;
    if (fromGeoName && toGeoName && fromGeoName === toGeoName) {
      return { geoNamesSame: true };
    }
    return null;
  };
}

export function routeDistanceWithin10PercentValidator(): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const googleKm = group.get('googleKm')?.value;
    const routeKm = group.get('routeKm')?.value;
    if (googleKm != null && routeKm != null && googleKm !== '' && routeKm !== '') {
      const min = googleKm * 0.9;
      const max = googleKm * 1.1;
      if (routeKm < min || routeKm > max) {
        return { routeDistanceOutOfRange: true };
      }
    }
    return null;
  };
}

export function atLeastOneRequiredValidator(controlNames: readonly string[], errorKey: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const hasAny = controlNames.some((name) => {
      const value = group.get(name)?.value;
      return value !== null && value !== undefined && value !== '';
    });
    return hasAny ? null : { [errorKey]: true };
  };
}