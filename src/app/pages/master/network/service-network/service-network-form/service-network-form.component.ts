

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
@Component({
  selector: 'app-service-network-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    DropdownModule,
    InputTextModule,
    ButtonModule,
    ConfirmDialogModule
  ],
  providers: [ConfirmationService],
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
      transitTime: [{ value: '', disabled: true }, [Validators.required, Validators.min(0)]]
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
          mode: selectedRoute.data.transportMode?.codeValue || '', // Show code in input
          transitTime: selectedRoute.data.t_hrs || ''
        }, { emitEvent: false });
        this.selectedTransportModeIdForNewLeg = selectedRoute.data.transportModeId;
      } else {
        this.newLegForm.patchValue({ from: '', to: '', mode: '', transitTime: '' }, { emitEvent: false });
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
      network: this.fb.array([])
    }, { validators: [this.geoNamesNotSameValidator()]});

    // If editing, patch form and network legs
    if (this.initialValue) {
      this.form.patchValue({
        name: this.initialValue.name || '',
        geoType: this.initialValue.geoType || null,
        fromGeoName: this.initialValue.fromGeoName || null,
        toGeoName: this.initialValue.toGeoName || null,
        serviceId: this.initialValue.serviceId || null,
        subServiceId: this.initialValue.subServiceId || null
      });
      // Manually load geoName options if geoType is present (for edit mode prefill)
      if (this.initialValue.geoType && this.geoTypeEndpoints[this.initialValue.geoType]) {
        const config = this.geoTypeEndpoints[this.initialValue.geoType];
        this.http.post<any>(
          environment.baseUrl + config.endpoint,
          config.payload
        ).subscribe(res => {
          const arr = res?.data?.data || [];
          this.fromGeoNameOptions = arr.map((item: any) => ({ label: config.optionLabel(item), value: item[config.optionValue] }));
          this.toGeoNameOptions = [...this.fromGeoNameOptions];
          this.cdr.markForCheck();
        });
      }
      // Manually load subService options if serviceId is present (for edit mode prefill)
      if (this.initialValue.serviceId) {
        this.http.post<any>(
          environment.baseUrl + 'subService/search-subService',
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
            transitTime: [leg.transitTime||0, [Validators.required, Validators.min(0)]]
          }));
        });
      }
    }

    // Custom validator: if network has entries, last entry's 'to' must match toGeoName

    // Auto-update network name field
    this.form.get('fromGeoName')?.valueChanges.subscribe(() => this.updateNetworkName());
    this.form.get('toGeoName')?.valueChanges.subscribe(() => this.updateNetworkName());
    this.form.get('serviceId')?.valueChanges.subscribe(() => this.updateNetworkName());
    this.form.get('subServiceId')?.valueChanges.subscribe(() => this.updateNetworkName());


    // Fetch geoType options
    this.http.post<any>(
      environment.baseUrl + 'quick/search-generalCode',
      { filters: { codeType: 'Geo' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe(res => {
      this.geoTypeOptions = res?.data?.data?.map((item: any) => ({ label: item.codeValue, value: item.codeValue }));
      this.cdr.markForCheck();
    });

    // Fetch service options
    this.http.post<any>(
      environment.baseUrl + 'service/search-service',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe(res => {
      this.serviceOptions = res?.data?.data?.map((item: any) => ({ label: item.nameCode, value: item.id }));
      this.cdr.markForCheck();
    });

    // Initialize routeOptions and subServiceOptions as empty arrays to avoid undefined errors
    this.routeOptions = [];
    this.subServiceOptions = [];
    // Listen for geoType changes to load geoName options
    this.form.get('geoType')?.valueChanges.subscribe((geoType: string) => {
      this.fromGeoNameOptions = [];
      this.toGeoNameOptions = [];
      if (geoType && this.geoTypeEndpoints[geoType]) {
        const config = this.geoTypeEndpoints[geoType];
        this.http.post<any>(
          environment.baseUrl + config.endpoint,
          config.payload
        ).subscribe(res => {
          const arr = res?.data?.data || [];
          this.fromGeoNameOptions = arr.map((item: any) => ({ label: config.optionLabel(item), value: item[config.optionValue] }));
          this.toGeoNameOptions = [...this.fromGeoNameOptions];
          this.cdr.markForCheck();
        });
      }
    });

    // Listen for serviceId changes to load subService options
    this.form.get('serviceId')?.valueChanges.subscribe((serviceId: string) => {
      this.subServiceOptions = [];
      if (serviceId) {
        this.http.post<any>(
          environment.baseUrl + 'subService/search-subService',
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
      environment.baseUrl + 'transportRoute/search-transport',
      { sortBy: 'name', sortOrder: 'asc', include: { transportMode: true } }
    ).subscribe(res => {
      const arr = res?.data?.data || [];
      this.routeOptions = arr.map((item: any) => ({ label: item.name, value: item.id, data: item }));
      // Extract unique transport modes from all routes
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


  // Submit handler
  onSubmit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.form.updateValueAndValidity();
      return;
    }
    // Build payload
    const networkLegs = this.networkArray.controls.map(ctrl => {
      // Find the selected route to get the transportModeId
      const routeId = ctrl.get('routeId')?.value;
      const selectedRoute = this.routeOptions.find(opt => opt.value === routeId);
      return {
        routeId: routeId,
        from: ctrl.get('from')?.value,
        to: ctrl.get('to')?.value,
        // Send transportModeId if available, else fallback to mode value
        mode: ctrl.get('mode')?.value,
        transitTime: ctrl.get('transitTime')?.value
      };
    });
    const payload = {
      name: this.form.get('name')?.value,
      geoType: this.form.get('geoType')?.value,
      fromGeoName: this.form.get('fromGeoName')?.value,
      toGeoName: this.form.get('toGeoName')?.value,
      serviceId: this.form.get('serviceId')?.value,
      subServiceId: this.form.get('subServiceId')?.value,
      network: networkLegs
    };
    // Check for edit mode (update) or add mode
    const initialValue = (window.history.state && window.history.state.initialValue) ? window.history.state.initialValue : null;
    if (initialValue && initialValue.id) {
      // Edit mode: call update API with id in header, use PUT
      this.http.put<any>(
        environment.baseUrl + 'serviceNetwork/update-serviceNetwork/' + initialValue.id,
        payload,
        { headers: { id: initialValue.id } }
      ).subscribe(res => {
        this.utilityService.openSnackBar('Service network updated successfully.');
        this.router.navigate(['/master/network/service-network']);
      });
    } else {
      // Add mode: call add API
      this.http.post<any>(environment.baseUrl + 'serviceNetwork/add-serviceNetwork', payload).subscribe(res => {
        this.utilityService.openSnackBar('Service network saved successfully.');
        this.router.navigate(['/master/network/service-network']);
      });
    }
  }

  // Custom validator: fromGeoName and toGeoName must not be the same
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
  // Add a new network leg (row)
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
    // Auto-fill fields when routeId changes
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
  // Remove a network leg (row) and all rows below it, with confirmation
  removeNetworkLeg(index: number) {
    const arr = this.networkArray;
    const rowsToDelete = arr.length - index;
    let message = 'Are you sure you want to delete this row?';
    if (rowsToDelete > 1) {
      message = `Deleting this row will also delete ${rowsToDelete - 1} row(s) below. Are you sure?`;
    }
    this.confirmationService.confirm({
      message,
      header: 'Delete Confirmation',
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        while (arr.length > index) {
          arr.removeAt(index);
        }
        this.form.updateValueAndValidity();
      }
    });
  }
  // Helper to update the network name field
  updateNetworkName() {
    const from = this.form.get('fromGeoName')?.value || '';
    const to = this.form.get('toGeoName')?.value || '';
    const serviceId = this.form.get('serviceId')?.value;
    const subServiceId = this.form.get('subServiceId')?.value;
    // Find label for service and sub service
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
  // Add the new leg from the input row to the FormArray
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
      mode: this.newLegForm.get('mode')?.value || '', // Store id in FormArray
      transitTime: this.newLegForm.get('transitTime')?.value||0
    };
    // If table is empty, check from location matches main form
    if (this.networkArray.length === 0) {
      const mainFrom = this.form.get('fromGeoName')?.value;
      if (mainFrom && newLeg.from && mainFrom !== newLeg.from) {
        this.utilityService.openSnackBar('From point should be same');
        return;
      }
    } else {
      // If table is not empty, check previous leg's 'to' matches new leg's 'from'
      const prevLeg = this.networkArray.at(this.networkArray.length - 1);
      const prevTo = prevLeg.get('to')?.value;
      if (prevTo && newLeg.from && prevTo !== newLeg.from) {
        this.utilityService.openSnackBar('Each new leg must start from the previous leg\'s To location');
        return;
      }
    }
    this.networkArray.push(this.fb.group({
      routeId: [newLeg.routeId, Validators.required],
      routeLabel: [newLeg.routeLabel],
      from: [newLeg.from, Validators.required],
      to: [newLeg.to, Validators.required],
      mode: [newLeg.mode, Validators.required],
      transitTime: [newLeg.transitTime||0, [Validators.required, Validators.min(0)]]
    }));
    this.networkArray.markAsTouched();
    this.form.updateValueAndValidity();
    this.newLegForm.reset({}, { emitEvent: false });
  }

  // Helper methods for displaying labels in the table
  getRouteLabel(routeId: any): string {
    const found = this.routeOptions.find((opt: any) => opt.value === routeId);
    if (found) return found.label;
    // fallback: look up in the FormArray
    const leg = this.networkArray.controls.find(ctrl => ctrl.get('routeId')?.value === routeId);
    return leg ? leg.get('routeLabel')?.value : '';
  }
  getModeLabel(mode: any): string {
    // Find the route that has this transportModeId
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
  // --- TYPEAHEAD HANDLERS ---

  onFilterFromGeoName(event: { filter: string }) {
    const geoType = this.form.get('geoType')?.value;
    if (!geoType || !this.geoTypeEndpoints[geoType]) return;
    const config = this.geoTypeEndpoints[geoType];
    this.commonFunctionService.typeaheadDropdown(
      environment.baseUrl + config.endpoint,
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
      environment.baseUrl + config.endpoint,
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
      environment.baseUrl + 'service/search-service',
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
      environment.baseUrl + 'subService/search-subService',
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
      // Table is empty, use fromGeoName from main form
      startsWithValue = this.form.get('fromGeoName')?.value || '';
    } else {
      // Table has entries, use last leg's 'to' value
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
      environment.baseUrl + 'transportRoute/search-transport',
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
    // Check if network exists and has items
    if(this.form.invalid){
      return false;
    }
    if (!network || network.length === 0) {
      return true;
    }
    // Check if fromGeoName matches first network item's 'from'
    if (fromGeoName !== network[0].from) {
      return false;
    }
    // Check if toGeoName matches last network item's 'to'
    const lastIndex = network.length - 1;
    if (toGeoName !== network[lastIndex].to) {
      return false;
    }
    // Check if network items are in order (each item's 'to' should match next item's 'from')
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
}