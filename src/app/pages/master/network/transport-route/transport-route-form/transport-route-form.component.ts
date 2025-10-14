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
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { NetworkService } from '../../network.service';
import { Button } from "primeng/button";
import { UtilityService } from 'src/app/layout/service/utility.service';

@Component({
  selector: 'app-transport-route-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DropdownModule, InputTextModule, InputNumberModule, CalendarModule, CardModule, FormsModule, TableModule, Button],
  templateUrl: './transport-route-form.component.html',
  styleUrl: './transport-route-form.component.scss'
})

export class TransportRouteFormComponent implements OnInit {
  @Input() model: any = null;
  @Input() mode: 'add' | 'edit' = 'add';
  @Output() close = new EventEmitter<void>();
  onReset() {
    if (this.form) this.form.reset();
    if (this.cardForm) this.cardForm.reset();
    if (this.cardEntries) this.cardEntries = [];
    if (this.fromGeoNameOptions) this.fromGeoNameOptions = [];
    if (this.toGeoNameOptions) this.toGeoNameOptions = [];
    if (this.cardToGeoNameOptions) this.cardToGeoNameOptions = [];
    if (this.cdr) this.cdr.markForCheck();
  }
  goBack() {
    this.close.emit();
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
    }
  }
  // Label for the submit button
  get submitLabel(): string {
    return this.mode === 'edit' ? 'Update Transport-Route' : 'Add Transport-Route';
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

  addCardEntry() {

    if (this.cardForm.valid) {
      this.cardEntries.push({
        from: this.cardForm.value.from,
        to: this.cardForm.value.to,
        distance: this.cardForm.value.distance
      });
      this.cardForm.reset();
      this.cdr.markForCheck();
    } else {
      this.cardForm.markAllAsTouched();
    }
  }
  form!: FormGroup;
  geoTypeOptions: { label: string; value: string }[] = [];
  fromGeoNameOptions: { label: string; value: string }[] = [];
  toGeoNameOptions: { label: string; value: string }[] = [];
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
    }
  };

  transportModes = [
    { label: 'Road', value: 'road' },
    { label: 'Rail', value: 'rail' },
    { label: 'Air', value: 'air' },
    { label: 'Sea', value: 'sea' }
  ];


  public utilityService: UtilityService;
  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
    private networkService: NetworkService,
    private router: Router,
    private _utilityService: UtilityService
  ) {
    this.utilityService = _utilityService;
  }

  ngOnInit() {
    console.log('TransportRouteFormComponent ngOnInit: form component created, mode:', this.mode, 'model:', this.model);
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
      googleKm: [null, [Validators.required, Validators.min(0)]],
      routeKm: [null, [Validators.required, Validators.min(0)]],
      t_days: [null, [Validators.required, Validators.min(0)]],
      t_hrs: [null, [Validators.required, Validators.min(0)]],
    }, { validators: [geoNamesNotSameValidator(), routeDistanceWithin10PercentValidator()] });
    this.cardForm = new FormBuilder().group({
      from: ['', Validators.required],
      to: ['', Validators.required],
      distance: [null, Validators.required]
    }, { validators: fromToNotSameValidator() });

    // Patch form with model if present (edit mode)
    if (this.model) {
      // First, set geoType so geoName options load
      this.form.patchValue({ geoType: this.model.geoType });
      // Helper to patch all fields and fetch lat/lng
      const patchAllFields = () => {
        this.form.patchValue({
          name: this.model.name,
          fromGeoName: this.model.fromGeoName,
          toGeoName: this.model.toGeoName,
          transportMode: this.model.transportMode,
          fromLatitude: this.model.fromLatitude,
          fromLongitude: this.model.fromLongitude,
          toLatitude: this.model.toLatitude,
          toLongitude: this.model.toLongitude,
          googleKm: this.model.googleKm,
          routeKm: this.model.routeKm,
          t_days: this.model.t_days,
          t_hrs: this.model.t_hrs
        });
        // Manually trigger lat/lng fetch for edit values
        if (this.model.fromGeoName) {
          this.http.post<any>(environment.baseUrl + 'public/getLocation', { address: this.model.fromGeoName }).subscribe((res: any) => {
            const loc = res?.data?.location;
            if (loc) {
              this.form.patchValue({ fromLatitude: loc.lat, fromLongitude: loc.lng });
            }
          });
        }
        if (this.model.toGeoName) {
          this.http.post<any>(environment.baseUrl + 'public/getLocation', { address: this.model.toGeoName }).subscribe((res: any) => {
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
        this.http.post<any>(environment.baseUrl + config.endpoint, config.payload).subscribe((res: any) => {
          if (res && res.data && Array.isArray(res.data.data)) {
            const geoNameOptions = res.data.data.map((item: any) => ({
              label: config.optionLabel(item),
              value: item[config.optionValue]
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
    // Fetch and set lat/lng when fromGeoName changes
    this.form.get('fromGeoName')?.valueChanges.subscribe((fromGeoName: string) => {
      if (fromGeoName) {
        this.http.post<any>(environment.baseUrl + 'public/getLocation', { address: fromGeoName }).subscribe((res: any) => {
          const loc = res?.data?.location;
          if (loc) {
            this.form.patchValue({
              fromLatitude: loc.lat,
              fromLongitude: loc.lng
            });
          }
        });
      } else {
        this.form.patchValue({ fromLatitude: null, fromLongitude: null });
      }
    });

    // Fetch and set lat/lng when toGeoName changes
    this.form.get('toGeoName')?.valueChanges.subscribe((toGeoName: string) => {
      if (toGeoName) {
        this.http.post<any>(environment.baseUrl + 'public/getLocation', { address: toGeoName }).subscribe((res: any) => {
          const loc = res?.data?.location;
          if (loc) {
            this.form.patchValue({
              toLatitude: loc.lat,
              toLongitude: loc.lng
            });
          }
        });
      } else {
        this.form.patchValue({ toLatitude: null, toLongitude: null });
      }
    });

    // Autofill Google distance, hours, and days when lat/lng and mode are set
    this.form.valueChanges
      .pipe(debounceTime(400))
      .subscribe((values: any) => {
        const fromLat = values?.fromLatitude;
        const fromLng = values?.fromLongitude;
        const toLat = values?.toLatitude;
        const toLng = values?.toLongitude;
        const mode = values?.transportMode;
        // Only call if all required values are present
        if (fromLat && fromLng && toLat && toLng && mode) {
          const payload = {
            origins: `${fromLat},${fromLng}`,
            destinations: `${toLat},${toLng}`,
            mode: mode
          };
          this.http.post<any>(environment.baseUrl + 'public/getKilometer', payload).subscribe((res: any) => {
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
      });

    // Fetch geoType options from API
    this.http.post<any>(environment.baseUrl + 'quick/search-generalCode', { filters: { codeType: 'Geo' } }).subscribe((res: any) => {
      if (res && res.data && res.data.data) {
        this.geoTypeOptions = res.data.data.map((item: any) => ({ label: item.codeValue, value: item.id }));
        // Now patch form in edit mode
        if (this.model) {
          // Set geoType and trigger valueChanges
          this.form.get('geoType')?.setValue(this.model.geoType, { emitEvent: true });
          // Wait for geoName options to load, then patch all fields
          const geoTypeSub = this.form.get('geoType')?.valueChanges.subscribe(() => {
            // Patch all fields after geoName options are loaded
            this.form.patchValue({
              name: this.model.name,
              fromGeoName: this.model.fromGeoName,
              toGeoName: this.model.toGeoName,
              transportMode: this.model.transportMode,
              fromLatitude: this.model.fromLatitude,
              fromLongitude: this.model.fromLongitude,
              toLatitude: this.model.toLatitude,
              toLongitude: this.model.toLongitude,
              googleKm: this.model.googleKm,
              routeKm: this.model.routeKm,
              t_days: this.model.t_days,
              t_hrs: this.model.t_hrs
            });
            geoTypeSub?.unsubscribe();
          });
          // If via entries exist, patch them
          if (this.model.via) {
            this.cardEntries = this.model.via.map((v: any) => ({
              from: v.from,
              to: v.to,
              distance: v.kilometers
            }));
          }
        }
      }
    });

    // Watch for changes in geoType to load geo names
    this.form.get('geoType')?.valueChanges.subscribe((geoTypeId: string) => {
      // Find selected geo type value
      const selectedGeoType = this.geoTypeOptions.find((opt: { label: string; value: string }) => opt.value === geoTypeId)?.label;
      if (selectedGeoType && this.geoTypeEndpoints[selectedGeoType]) {
        const config = this.geoTypeEndpoints[selectedGeoType];
        this.http.post<any>(environment.baseUrl + config.endpoint, config.payload).subscribe((res: any) => {
          if (res && res.data && Array.isArray(res.data.data)) {
            this.fromGeoNameOptions = res.data.data.map((item: any) => ({
              label: config.optionLabel(item),
              value: item[config.optionValue]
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
  }

  onCancel() {
    this.utilityService.openSnackBar('Action cancelled.');
    this.close.emit();
  }

  onSubmit() {
    Object.keys(this.form.controls).forEach(key => {
      const control = this.form.get(key);
    });
    if (this.form.valid) {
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
        transportMode: this.form.get('transportMode')?.value,
        googleKm: this.form.get('googleKm')?.value,
        routeKm: this.form.get('routeKm')?.value,
        t_hrs: this.form.get('t_hrs')?.value,
        t_days: this.form.get('t_days')?.value,
        geoType: this.form.get('geoType')?.value,
        // via: this.cardEntries.map(e => ({ from: e.from, to: e.to, kilometers: e.distance }))
      };
      if (this.mode === 'edit' && this.model && this.model.id) {
        this.networkService.updateTransportRoute(this.model.id, payload).subscribe(res => {
          this.utilityService.openSnackBar('Transport route updated successfully.');
          this.close.emit();
        });
      } else {
        this.networkService.addTransportRoute(payload).subscribe(res => {
          this.utilityService.openSnackBar('Transport route saved successfully.');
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
    const mode = this.form.get('transportMode')?.value;
    let route = '';
    if (fromGeo && toGeo) {
      route = `${fromGeo} to ${toGeo}`;
      if (mode) {
        route += ` – ${mode.charAt(0).toUpperCase() + mode.slice(1)}`;
      }
      if (this.cardEntries.length > 0) {
        route += ' via ';
        route += this.cardEntries
          .map(seg => `${seg.from} to ${seg.to} – ${seg.distance} km`)
          .join(', ');
      }
      return route;
    }
    return '';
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
