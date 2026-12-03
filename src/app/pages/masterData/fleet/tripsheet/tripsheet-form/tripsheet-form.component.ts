import { TranslationService } from '@/core/i18n/translation.service';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { primeNgModules } from '@/importPrimeNg';
import { DRIVER_MASTER_ENDPOINTS, LOCATION_ENDPOINTS, VEHICLE_ENDPOINTS } from '@/apiEndPoint';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { LazyMultiselectDropdownComponent } from '@/shared/lazy-multiselect-dropdown/lazy-multiselect-dropdown.component';
import { TripsheetService } from '../tripsheet.service';

export interface TripsheetHelper {
  driverId: string;
  driverName: string;
}

interface DriverOption {
  id: string;
  nameCode?: string;
  name?: string;
}

@Component({
  selector: 'app-tripsheet-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, primeNgModules, LazyDropdownComponent, LazyMultiselectDropdownComponent],
  templateUrl: './tripsheet-form.component.html',
  styleUrl: './tripsheet-form.component.scss'
})
export class TripsheetFormComponent implements OnInit, OnDestroy {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private utilityService = new UtilityService();
  private readonly destroy$ = new Subject<void>();

  private readonly driverNotInHelpersValidator: ValidatorFn = (
    control: AbstractControl
  ): ValidationErrors | null => {
    const driverId = this.editForm?.get('driverId')?.value;
    const helperIds = control.value;
    if (!driverId || !Array.isArray(helperIds) || !helperIds.length) {
      return null;
    }
    const driverIdStr = String(driverId);
    return helperIds.some((id: unknown) => String(id) === driverIdStr)
      ? { driverInHelpers: true }
      : null;
  };

  editForm!: FormGroup;
  loading = false;
  addEditType: 'Save' | 'Update' = 'Save';
  isReadOnly = false;

  vehicleEndpoint = VEHICLE_ENDPOINTS.GET_ALL;
  driverEndpoint = DRIVER_MASTER_ENDPOINTS.GET_ALL;
  locationEndpoint = LOCATION_ENDPOINTS.GET_ALL;

  vehiclePayload = { sortBy: 'vehicleNumber', sortOrder: 'asc', filters: { ownershipType: 'Own', trailer: false, vehicleStatus: { codeValue: 'DNA' } } };
  driverPayload = { sortBy: 'nameCode', sortOrder: 'asc', filters: { status: { codeValue: 'Available' } } };
  helpersPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    filters: { status: { codeValue: 'Available' } },
    select: { id: true, nameCode: true, name: true }
  };
  locationPayload = { sortBy: 'nameCode', sortOrder: 'asc' };

  vehicleSelectedOptionData: any = null;
  driverSelectedOptionData: any = null;
  branchSelectedOptionData: any = null;
  helpersSelectedOptionsData: DriverOption[] = [];
  private helperOptionsMap = new Map<string, DriverOption>();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private tripsheetService: TripsheetService
  ) { }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      vehicleId: [null, Validators.required],
      driverId: [null, Validators.required],
      fromDate: [null, Validators.required],
      toDate: [null],
      branchId: [null, Validators.required],
      helpers: [[], this.driverNotInHelpersValidator],
    });
    this.editForm
      .get('driverId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        const helpersControl = this.editForm.get('helpers');
        if (!helpersControl) {
          return;
        }
        helpersControl.updateValueAndValidity({ onlySelf: true, emitEvent: false });
        if (Array.isArray(helpersControl.value) && helpersControl.value.length > 0) {
          helpersControl.markAsTouched();
        }
      });
    const state = window.history.state;
    if (state && state.row) {
      this.addEditType = 'Update';
      // If editing, fetch detail and patch form
      this.tripsheetService.detailTripsheet(state.row.id, {
        include: {
          helpers: true,
          vehicle: { select: { id: true, vehicleNumber: true } },
          driver: { select: { id: true, nameCode: true } },
          status: { select: { id: true, codeValue: true } },
          branch: { select: { id: true, nameCode: true } }
        }
      }).subscribe((res: any) => {
        const data = res?.data?.data || {};
        this.vehicleSelectedOptionData = data.vehicle || null;
        this.driverSelectedOptionData = data.driver || null;
        this.branchSelectedOptionData = data.branch || null;
        const helperIds = this.hydrateHelpersFromDetail(data.helpers);
        this.editForm.patchValue({
          vehicleId: data.vehicle?.id || null,
          driverId: data.driver?.id || null,
          fromDate: data.fromDate ? new Date(data.fromDate) : null,
          toDate: data.toDate ? new Date(data.toDate) : null,
          branchId: data.branch?.id || null,
          helpers: helperIds,
        });
        this.editForm.get('helpers')?.updateValueAndValidity({ onlySelf: true, emitEvent: false });
      });
    } else {
      this.addEditType = 'Save';
    }
    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
  }

  private hydrateHelpersFromDetail(rawHelpers: unknown): string[] {
    this.helperOptionsMap.clear();
    if (!Array.isArray(rawHelpers)) {
      this.helpersSelectedOptionsData = [];
      return [];
    }

    const helperIds: string[] = [];
    const seededHelpers: DriverOption[] = [];

    for (const helper of rawHelpers) {
      if (typeof helper === 'string' && helper) {
        helperIds.push(helper);
      } else if (helper && typeof helper === 'object') {
        const record = helper as Record<string, unknown>;
        const driverId = String(record['driverId'] || record['id'] || '');
        if (driverId) {
          const driverLabel = String(record['driverName'] || record['nameCode'] || record['name'] || '');
          const option: DriverOption = {
            id: driverId,
            nameCode: driverLabel,
            name: String(record['name'] || driverLabel)
          };
          helperIds.push(driverId);
          seededHelpers.push(option);
          this.helperOptionsMap.set(driverId, option);
        }
      }
    }

    this.helpersSelectedOptionsData = seededHelpers;
    return helperIds;
  }

  onHelpersSelect(options: DriverOption[]): void {
    const selected = Array.isArray(options) ? options : [];
    this.helpersSelectedOptionsData = selected;
    for (const option of selected) {
      if (option?.id) {
        this.helperOptionsMap.set(String(option.id), option);
      }
    }
  }

  onSubmit() {
    if (this.editForm.valid) {
      this.onUpdateTripsheet();
    } else {
      this.editForm.markAllAsTouched();
    }
  }

  onReset(): void {
    this.editForm.reset({
      vehicleId: null,
      driverId: null,
      fromDate: null,
      toDate: null,
      branchId: null,
      helpers: [],
    });
    this.vehicleSelectedOptionData = null;
    this.driverSelectedOptionData = null;
    this.branchSelectedOptionData = null;
    this.helpersSelectedOptionsData = [];
    this.helperOptionsMap.clear();
  }

  onCancel() {
    this.router.navigate(['/masterData/fleet/tripsheet']);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onUpdateTripsheet() {
    if (this.editForm.valid) {
      this.loading = true;
      const id = window?.history?.state?.row?.id;
      const formValue = this.editForm.getRawValue();
      const helperIds: string[] = Array.isArray(formValue.helpers) ? formValue.helpers : [];
      const helpers: TripsheetHelper[] = helperIds
        .filter((driverId) => !!driverId)
        .map((driverId) => {
          const option = this.helperOptionsMap.get(String(driverId));
          return {
            driverId: String(driverId),
            driverName: option?.nameCode || option?.name || ''
          };
        });
      const data = {
        vehicleId: formValue.vehicleId,
        driverId: formValue.driverId,
        fromDate: formValue.fromDate,
        toDate: formValue.toDate,
        branchId: formValue.branchId,
        helpers
      };
      if (id) {
        this.tripsheetService.updateTripsheet(id, data).subscribe({
          next: () => {
            this.loading = false;
            this.router.navigate(['/masterData/fleet/tripsheet']);
          },
          error: () => {
            this.loading = false;
          }
        });
      } else {
        this.tripsheetService.addTripsheet(data).subscribe({
          next: () => {
            this.loading = false;
            this.router.navigate(['/masterData/fleet/tripsheet']);
          },
          error: () => {
            this.loading = false;
          }
        });
      }
    }
  }

}




