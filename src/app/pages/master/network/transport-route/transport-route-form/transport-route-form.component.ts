import { CommonFunctionService } from 'src/app/shared/services/common-function.service';
import { Component, OnInit, ChangeDetectorRef, Input, Output, EventEmitter, } from '@angular/core';
import { Router } from '@angular/router';
import { debounceTime } from 'rxjs/operators';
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
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { NetworkService } from '../../network.service';
import { Button } from "primeng/button";
import { UtilityService } from 'src/app/layout/service/utility.service';
import { combineLatest } from 'rxjs';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-transport-route-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DropdownModule, ButtonModule, InputTextModule, InputNumberModule, CalendarModule, CardModule, FormsModule, TableModule, TooltipModule, Button],
  templateUrl: './transport-route-form.component.html',
  styleUrl: './transport-route-form.component.scss'
})

export class TransportRouteFormComponent implements OnInit {
  private typeaheadTimeout: any;
  @Input() model: any = null;
  @Input() mode: 'add' | 'edit' | 'view' = 'add';
  @Output() close = new EventEmitter<void>();

  userHrsModel: number = 0;

  fromShipPointLatLng: { lat: number; lng: number } = {lat: 0, lng: 0};
  toShipPointLatLng: { lat: number; lng: number } = {lat: 0, lng: 0};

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
      // Log immediately after patching
      const logDays = this.form.get('user_days')?.value;
      const logHours = this.form.get('user_hrs')?.value;
      this.cdr.detectChanges();
      setTimeout(() => {
        const inputEl = document.querySelector('input[formcontrolname="user_hrs"]') as HTMLInputElement;
        if (inputEl) inputEl.blur();
      }, 0);
    } else {
      // Log that no normalization was needed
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
  // Used for Add Route button in header
  isMobile: boolean = false; // Set this based on your app's mobile detection logic

  openAddRouteDialog() {
    // TODO: Implement dialog logic for adding a route
  }
  ngDoCheck() {
    // Keep the 'name' control in sync with routeNameDisplay
    if (this.form) {
      const routeName = this.routeNameDisplay;
      if (this.form.get('name')?.value !== routeName) {
        this.form.get('name')?.setValue(routeName);
      }
      // Removed duplicate [UI LOG] here to avoid confusion
    }
  }
  // Label for the submit button
  get submitLabel(): string {
    return this.mode === 'edit' ? 'Update' : 'Save';
  }

  // Method to determine if the form is valid for submission (used by p-button)
  isFormValidForSubmission(): boolean {
    if (!this.form) {

      return false;
    }

    Object.keys(this.form.controls).forEach(key => {
      const control = this.form.get(key);
    });
    return this.form.valid;
  }


  // Card fields for add entry
  from: string = '';
  to: string = '';
  distance: number | null = null;
  cardForm!: FormGroup;
  cardEntries: Array<{ from: string; to: string; distance: number | null }> = [];
  get isViewMode(): boolean {
    return this.mode === 'view';
  }
  addCardEntry() {
    // Only allow first entry to have fromGeoName as 'from'
    const isFirstEntry = this.cardEntries.length === 0;
    if (!isFirstEntry && this.cardForm.value.from === this.form.get('fromGeoName')?.value) {
      this.cardForm.get('from')?.setErrors({ reservedFrom: true });
    }
    // Only allow auto row to have toGeoName as 'to'
    if (this.cardForm.value.to === this.form.get('toGeoName')?.value) {
      this.cardForm.get('to')?.setErrors({ reservedTo: true });
    }
    // Prevent 'to' from being equal to 'fromGeoName' or 'toGeoName'
    if (this.cardForm.value.to === this.form.get('fromGeoName')?.value || this.cardForm.value.to === this.form.get('toGeoName')?.value) {
      this.cardForm.get('to')?.setErrors({ reservedTo: true });
    }
    // Check for duplicate 'to' in user entries (always set error on 'to' field)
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
      // Remove auto row if present (only keep user entries)
      let userEntries = [...this.cardEntries];
      const totalDistance = this.form.get('googleKm')?.value || 0;
      // If last entry is auto row, remove it
      if (userEntries.length > 0 && userEntries[userEntries.length - 1].to === this.form.get('toGeoName')?.value) {
        userEntries = userEntries.slice(0, -1);
      }
      // Insert new entry BEFORE auto row (at end of user entries)
      userEntries = [...userEntries, newEntry];
      // Recalculate auto row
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
      // Chain logic: if table is empty, set 'from' to fromGeoName, else set to previous 'to'
      if (this.cardEntries.length === 0) {
        this.cardForm.get('from')?.setValue(this.form.get('fromGeoName')?.value);
      } else {
        // Find last user entry (ignore auto row)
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
  fromGeoNameOptions: { label: string; value: string; data?: any}[] = [];
  toGeoNameOptions: { label: string; value: string; data?: any}[] = [];
  cardToGeoNameOptions: { label: string; value: string }[] = [];
  cardGeoType: string = '';
  geoTypeEndpoints: { [key: string]: { endpoint: string; optionLabel: (item: any) => string; optionValue: string; payload: any } } = {
    'State': {
      endpoint: 'state/search-state',
      optionLabel: (item: any) => `${item.code} - ${item.name}`,
      optionValue: 'name',
      payload: {}
    },
    'City': {
      endpoint: 'city/search-city',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: {}
    },
    'District': {
      endpoint: 'district/search-district',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: {}
    },
    'Country': {
      endpoint: 'country/search-country',
      optionLabel: (item: any) => `${item.code} - ${item.name}`,
      optionValue: 'name',
      payload: {}
    },
    'Suburb': {
      endpoint: 'Suburb/search-Suburb',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: {}
    },
    'Subzone': {
      endpoint: 'subzone/search-subZone',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: {}
    },
    'Zone': {
      endpoint: 'zone/search-zone',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: {}
    },
    'Region': {
      endpoint: 'region/search-region',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: {}
    },
    'Postalcode': {
      endpoint: 'postalCode/search-postalCode',
      optionLabel: (item: any) => item.code,
      optionValue: 'code',
      payload: {}
    },
    'ShipPoint': {
      endpoint: 'shipPoint/search-shipPoint',
      optionLabel: (item: any) => item.name,
      optionValue: 'name',
      payload: {}
    }
  };

  transportModes: any[] = [];


  public utilityService: UtilityService;
  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private networkService: NetworkService,
    private router: Router,
    private _utilityService: UtilityService,
    private commonFunctionService: CommonFunctionService
  ) {
    this.utilityService = _utilityService;
  }
  // Centralized API endpoints as a class property
  endpoints = {
    quickCode: 'quick/search-generalCode',
    getLocation: 'public/getLocation',
    getKilometer: 'public/getKilometer',
    transportMode: 'quick/search-generalCode',
    // Add more endpoints here as needed
  };

  // Typeahead and sorting for Geo Type dropdown
  onGeoTypeDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'Geo' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.geoTypeOptions = arr.map((s: any) => ({ label: s.codeValue, value: s.id }));
    });
  }

  onFromGeonameChange(event: any) {
    const selected = this.fromGeoNameOptions.find(opt => opt.value === event.value);
    const fromGeoName = selected?.value;
    if (selected && selected?.data) {
      this.fromShipPointLatLng = {
        lat: selected?.data?.latitude,
        lng: selected?.data?.longitude
      };
    }
    if (fromGeoName && (this.fromShipPointLatLng?.lat == null || this.fromShipPointLatLng?.lng == null)) {
             this.http.post<any>(environment.baseUrls.api + 'public/getLocation', { address: fromGeoName }).subscribe((res: any) => {
               const loc = res?.data?.location;
               if (loc) {
                 this.form.patchValue({
                   fromLatitude: loc.lat,
                   fromLongitude: loc.lng
                 });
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
    if (selected && selected?.data) {
      this.toShipPointLatLng = {
        lat: selected?.data?.latitude,
        lng: selected?.data?.longitude
      };
    }
    if (toGeoName && (this.toShipPointLatLng?.lat == null || this.toShipPointLatLng?.lng == null)) {
        this.http.post<any>(environment.baseUrls.api + 'public/getLocation', { address: toGeoName }).subscribe((res: any) => {
          const loc = res?.data?.location;
          if (loc) {
            this.form.patchValue({
              toLatitude: loc.lat,
              toLongitude: loc.lng
            });
          }
        });
      } else {
        this.form.patchValue({ toLatitude: this.toShipPointLatLng?.lat ?? null, toLongitude: this.toShipPointLatLng?.lng ?? null });
      }
      this.triggerKilometerApi();
  }

  // Typeahead and sorting for From Geo Name dropdown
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
      this.fromGeoNameOptions = arr.map((item: any) => ({ label: config.optionLabel(item), value: item[config.optionValue], data: item }));
    });
  }

  // Typeahead and sorting for To Geo Name dropdown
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
      this.toGeoNameOptions = arr.map((item: any) => ({ label: config.optionLabel(item), value: item[config.optionValue], data: item }));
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
        const payload = {
          origins: `${fromLat},${fromLng}`,
          destinations: `${toLat},${toLng}`,
          mode: modeLabel
        };
        this.http.post<any>(environment.baseUrls.api + 'public/getKilometer', payload).subscribe((res: any) => {
          const data = res?.data;
          let patch: any = {};
          if (data?.distance) {
            if (this.form.get('googleKm')?.value !== data.distance.kilometers) {
              patch.googleKm = data.distance.kilometers || null;
            }
          }
          if (data?.duration) {
            // Convert duration value (seconds) to days and remaining hours
            const seconds = data.duration.value || 0;
            const totalHours = Math.floor(seconds / 3600);
            const days = Math.floor(totalHours / 24);
            const hours = totalHours % 24;
            if (this.form.get('t_days')?.value !== days) {
              patch.t_days = days;
            }
            if (this.form.get('t_hrs')?.value !== hours) {
              patch.t_hrs = hours;
            }
          }
          if (Object.keys(patch).length > 0) {
            this.form.patchValue(patch, { emitEvent: false });
          }
        });
      }
  };

  ngOnInit() {
    this.form = new FormBuilder().group({
      // Basic Information
      name: ['', [Validators.required]],
      geoType: [null, [Validators.required]],
      fromGeoName: ['', [Validators.required]],
      toGeoName: ['', [Validators.required]],
      transportMode: [null, [Validators.required]],
      // Location Information
      fromLatitude: [null],
      fromLongitude: [null],
      toLatitude: [null],
      toLongitude: [null],
      // These values can be auto-filled via Google API, but should remain optional so the
      // user can save routes even when lat/long is not available.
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

    // Sync userHrsModel with form value
    this.userHrsModel = this.form?.get('user_hrs')?.value ?? 0;
    // --- Simple User Days/Hours Normalization Logic ---
    const normalizeUserDaysHours = () => {
      let userDays = this.form.get('user_days')?.value ?? 0;
      let userHours = this.form.get('user_hrs')?.value ?? 0;
      let totalHours = (userDays * 24) + userHours;
      let newDays = Math.floor(totalHours / 24);
      let newHours = totalHours % 24;
      if (newDays !== userDays || newHours !== userHours) {
        this.form.patchValue({ user_days: newDays, user_hrs: newHours }, { emitEvent: false });
      }
    };
    // Only normalize when user_hrs changes via (onChange) handler in template

    // --- User Time Range Validator ---
    function userTimeWithinRangeValidator(): ValidatorFn {
      return (group: AbstractControl): ValidationErrors | null => {
        const googleDays = group.get('t_days')?.value ?? 0;
        const googleHours = group.get('t_hrs')?.value ?? 0;
        const googleTotalHours = (googleDays * 24) + googleHours;
        const userDays = group.get('user_days')?.value ?? 0;
        const userHours = group.get('user_hrs')?.value ?? 0;
        const userTotalHours = (userDays * 24) + userHours;
        if (googleTotalHours === 0) return null; // avoid division by zero
        const min = Math.floor(googleTotalHours * 0.9);
        const max = Math.ceil(googleTotalHours * 1.1);
        if (userTotalHours > max) {
          return { userDaysOutOfRange: true };
        }
        if (userTotalHours < min) {
          return { userHoursOutOfRange: true };
        }
        return null;
      };
    }
    this.cardForm = new FormBuilder().group({
      from: ['', Validators.required],
      to: ['', Validators.required],
      distance: [null, [Validators.required, this.distanceLimitValidator()]]
    }, { validators: fromToNotSameValidator() });

    // Patch form with model if present (edit mode)
    if (this.model) {
      // First, set geoType so geoName options load
      let geoTypeId = this.model.geoType?.id || this.model.geoTypeId;
      if (!geoTypeId && this.model.geoType?.codeValue && Array.isArray(this.geoTypeOptions)) {
        // Try to find the ID from geoTypeOptions using codeValue
        const found = this.geoTypeOptions.find(opt => opt.label === this.model.geoType.codeValue);
        geoTypeId = found ? found.value : undefined;
      }
      if (!geoTypeId && typeof this.model.geoType === 'string') {
        geoTypeId = this.model.geoType;
      }
      this.form.patchValue({ geoType: geoTypeId });
      // Helper to patch all fields and fetch lat/lng
       const patchAllFields = () => {
         this.form.patchValue({
           name: this.model.name,
           fromGeoName: this.model.fromGeoName,
           toGeoName: this.model.toGeoName,
           transportMode: this.model.transportMode?.id || this.model.transportModeId || this.model.transportMode,
           fromLatitude: this.model.fromLatitude,
           fromLongitude: this.model.fromLongitude,
           toLatitude: this.model.toLatitude,
           toLongitude: this.model.toLongitude,
           googleKm: this.model.googleKm,
           routeKm: this.model.routeKm,
           t_days: this.model.t_days,
           t_hrs: this.model.t_hrs,
           user_days: this.model.user_days,
           user_hrs: this.model.user_hrs
         });
         // Manually trigger lat/lng fetch for edit values
         if (this.model.fromGoogleLoc?.latitude != null && this.model.fromGoogleLoc?.longitude != null) {
           this.form.patchValue({ fromLatitude: this.model.fromGoogleLoc.latitude, fromLongitude: this.model.fromGoogleLoc.longitude });
         }else if (this.model.fromGeoName) {
           this.http.post<any>(environment.baseUrls.api + 'public/getLocation', { address: this.model.fromGeoName }).subscribe((res: any) => {
             const loc = res?.data?.location;
             if (loc) {
               this.form.patchValue({ fromLatitude: loc.lat, fromLongitude: loc.lng });
             }
           });
         }
         if (this.model.toGoogleLoc?.latitude != null && this.model.toGoogleLoc?.longitude != null) {
           this.form.patchValue({ toLatitude: this.model.toGoogleLoc.latitude, toLongitude: this.model.toGoogleLoc.longitude });
         } else if (this.model.toGeoName) {
           this.http.post<any>(environment.baseUrls.api + 'public/getLocation', { address: this.model.toGeoName }).subscribe((res: any) => {
             const loc = res?.data?.location;
             if (loc) {
               this.form.patchValue({ toLatitude: loc.lat, toLongitude: loc.lng });
             }
           });
         }
       };
      // Wait for geoName options to load, then patch all fields
      const geoTypeSub = this.form.get('geoType')?.valueChanges.subscribe(() => {
        patchAllFields();
        geoTypeSub?.unsubscribe();
      });
      // If via entries exist, patch them
      if (this.model.via) {
        this.cardEntries = this.model.via.map((v: any) => ({
          from: v.from,
          to: v.to,
          distance: v.kilometers
        }));
        // After patching cardEntries, set cardForm 'from' field using chain logic
        this.setCardFormFromField();
      }
      // If geoType is already set, manually trigger value change to load geoName options and patch fields
      if (this.form.get('geoType')?.value) {
        setTimeout(() => {
          this.form.get('geoType')?.setValue(this.model.geoType);
        }, 100);
      }
    }
    // Card geo type watcher (if you want a dropdown for geo type in card, otherwise set manually)
    // Example: If you want to use the same geo type as main form, you can do:
    this.form.get('GeoType')?.valueChanges.subscribe((geoTypeId: string) => {
      const selectedGeoType = this.geoTypeOptions.find((opt: { label: string; value: string }) => opt.value === geoTypeId)?.label;
      if (selectedGeoType && this.geoTypeEndpoints[selectedGeoType]) {
        const config = this.geoTypeEndpoints[selectedGeoType];
        this.http.post<any>(environment.baseUrls.api + config.endpoint, config.payload).subscribe((res: any) => {
          if (res && res.data && Array.isArray(res.data.data)) {
            const geoNameOptions = res.data.data.map((item: any) => ({
              label: config.optionLabel(item),
              value: item[config.optionValue],
              data: item
            }));
            this.fromGeoNameOptions = geoNameOptions;
            this.toGeoNameOptions = [...geoNameOptions];
            this.cardToGeoNameOptions = [...geoNameOptions];
          }
        });
      } else {
        this.fromGeoNameOptions = [];
        this.toGeoNameOptions = [];
        this.cardToGeoNameOptions = [];
      }
    });
    

    // Only trigger kilometer API when geoName or transportMode changes and lat/lng are present
   

    // this.form.get('fromGeoName')?.valueChanges.subscribe(() => {
    //   triggerKilometerApi();
    // });
    // this.form.get('toGeoName')?.valueChanges.subscribe(() => {
    //   triggerKilometerApi();
    // });
    this.form.get('transportMode')?.valueChanges.subscribe(() => {
      this.triggerKilometerApi();
    });

    // Fetch geoType options from API with sorting
    this.http.post<any>(
      environment.baseUrls.api + 'quick/search-generalCode',
      { filters: { codeType: 'Geo' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      if (res && res.data && res.data.data) {
        this.geoTypeOptions = res.data.data.map((item: any) => ({ label: item.codeValue, value: item.id }));
        // Now patch form in edit mode, but only after geoTypeOptions are loaded
        if (this.model) {
          // Resolve geoTypeId from model
          let geoTypeId = this.model.geoType?.id || this.model.geoTypeId;
          if (!geoTypeId && this.model.geoType?.codeValue && Array.isArray(this.geoTypeOptions)) {
            const found = this.geoTypeOptions.find(opt => opt.label === this.model.geoType.codeValue);
            geoTypeId = found ? found.value : undefined;
          }
          if (!geoTypeId && typeof this.model.geoType === 'string') {
            geoTypeId = this.model.geoType;
          }
          this.form.get('geoType')?.setValue(geoTypeId, { emitEvent: true });
          // Wait for geoName options to load, then patch all fields
          const geoTypeSub = this.form.get('geoType')?.valueChanges.subscribe(() => {
            this.form.patchValue({
              name: this.model.name,
              fromGeoName: this.model.fromGeoName,
              toGeoName: this.model.toGeoName,
              transportMode: this.model.transportMode?.id || this.model.transportModeId || this.model.transportMode,
              fromLatitude: this.model.fromLatitude,
              fromLongitude: this.model.fromLongitude,
              toLatitude: this.model.toLatitude,
              toLongitude: this.model.toLongitude,
              googleKm: this.model.googleKm,
              routeKm: this.model.routeKm,
              t_days: this.model.t_days,
              t_hrs: this.model.t_hrs,
              user_days: this.model.user_days,
              user_hrs: this.model.user_hrs
            });
            geoTypeSub?.unsubscribe();
            // If via entries exist, patch them
            if (this.model.via) {
              this.cardEntries = this.model.via.map((v: any) => ({
                from: v.from,
                to: v.to,
                distance: v.kilometers
              }));
            }
            // FINAL: After all patches and async, set cardForm 'from' field using chain logic (with delay to ensure UI update)
            setTimeout(() => {
              this.setCardFormFromField();
            }, 50);
          });
        }
      }
    });

    // Fetch transport modes from API with sorting
    this.http.post<any>(
      environment.baseUrls.api + 'quick/search-generalCode',
      { filters: { codeType: 'TransportMode' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      if (res && res.data && res.data.data) {
        this.transportModes = res.data.data.map((item: any) => ({ label: item.codeValue, value: item.id }));
        this.cdr.markForCheck();
        if (this.model && this.model.transportMode) {
          let modeId = null;
          if (typeof this.model.transportMode === 'object' && this.model.transportMode.codeValue) {
            // Find by codeValue
            const found = this.transportModes.find(opt => opt.label === this.model.transportMode.codeValue);
            modeId = found ? found.value : null;
          } else if (this.model.transportMode.id) {
            // Use id directly
            modeId = this.model.transportMode.id;
          } else {
            // Fallback
            modeId = this.model.transportMode;
          }
          this.form.patchValue({ transportMode: modeId });
        }
      }
    });

    // Watch for changes in geoType to load geo names
    this.form.get('geoType')?.valueChanges.subscribe((geoTypeId: string) => {
      // Find selected geo type value
      const selectedGeoType = this.geoTypeOptions.find((opt: { label: string; value: string }) => opt.value === geoTypeId)?.label;
      if (selectedGeoType && this.geoTypeEndpoints[selectedGeoType]) {
        const config = this.geoTypeEndpoints[selectedGeoType];
        this.http.post<any>(
          environment.baseUrls.api + config.endpoint,
          { ...config.payload, sortBy: config.optionValue, sortOrder: 'asc' }
        ).subscribe((res: any) => {
          if (res && res.data && Array.isArray(res.data.data)) {
            this.fromGeoNameOptions = res.data.data.map((item: any) => ({
              label: config.optionLabel(item),
              value: item[config.optionValue],
              data: item
            }));
            this.toGeoNameOptions = [...this.fromGeoNameOptions];
            // Patch fromGeoName and toGeoName after options are loaded (edit mode)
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
    // Set initial value for cardForm 'from' field to fromGeoName
    this.cardForm.get('from')?.setValue(this.form.get('fromGeoName')?.value);
    // Update cardForm 'from' ONLY when fromGeoName changes AND table is empty
    this.form.get('fromGeoName')?.valueChanges.subscribe((fromGeoName: string) => {
      if (this.cardEntries.length === 0) {
        this.cardForm.get('from')?.setValue(fromGeoName);
      } else {
      }
    });
    // After patching model data, always set cardForm 'from' field using chain logic
    this.setCardFormFromField();
  }

  onCancel() {
    this.utilityService.showInfo('Action cancelled.');
    this.close.emit();
  }

  onSubmit() {
    Object.keys(this.form.controls).forEach(key => {
      const control = this.form.get(key);
    });
    if (this.form.valid) {
      // Build via array from cardTableData, exclude entries with zero or negative distance
      const viaEntries = this.cardTableData
        .filter(e => (e.distance ?? 0) > 0)
        .map(e => ({ from: e.from, to: e.to, kilometers: e.distance }));
      const payload: any = {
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
        this.networkService.updateTransportRoute(this.model.id, payload).subscribe(res => {
          this.utilityService.showSuccess('Transport route updated successfully.');
          this.close.emit();
        });
      } else {
        this.networkService.addTransportRoute(payload).subscribe(res => {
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
        // Exclude the last entry (auto-generated)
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
    // Only add auto row if lastTo is not fromGeoName or toGeoName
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
    // If after delete, less than 2 entries remain, clear all (to remove any auto row)
    if (this.cardEntries.length < 2) {
      this.cardEntries = [];
    } else {
      // If next exists, set its 'from' to deleted row's 'from'
      if (index < this.cardEntries.length) {
        this.cardEntries[index].from = deletedFrom;
      }
    }
    this.setCardFormFromField();
    this.cdr.detectChanges();
  }

  setCardFormFromField() {

    if (this.cardEntries.length > 0) {
      // Set 'from' to the last entry's 'from' value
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
      // Get last entry's distance (excluding auto row)
      let lastEntryDistance = 0;
      if (this.cardEntries && this.cardEntries.length > 0) {
        // If last entry is auto row, use previous
        const lastUserIndex = this.cardEntries.length > 1 && this.cardEntries[this.cardEntries.length - 1].to === this.form.get('toGeoName')?.value
          ? this.cardEntries.length - 2
          : this.cardEntries.length - 1;
        if (lastUserIndex >= 0) {
          lastEntryDistance = this.cardEntries[lastUserIndex].distance || 0;
        }
      }
      // Validation: last entry distance + new value cannot exceed googleKm
      if (googleKm != null && (lastEntryDistance + value > googleKm)) {
        return { distanceSumExceedsGoogle: true };
      }
      // Also keep original check for single entry
      if (googleKm != null && value > googleKm) return { distanceExceedsGoogle: true };
      return null;
    };
  }
}

// Validator functions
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
    // Only validate if both are non-empty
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
    // Only validate if both are numbers and not null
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
