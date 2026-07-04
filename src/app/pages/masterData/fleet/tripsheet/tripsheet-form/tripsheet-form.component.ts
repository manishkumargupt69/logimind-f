import { TranslationService } from '@/core/i18n/translation.service';
import { Component, OnInit, inject } from '@angular/core';
import { UtilityService } from 'src/app/layout/service/utility.service';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ReactiveFormsModule } from '@angular/forms';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { ConfigService } from '@/pages/master/config/config.service';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from 'src/app/shared/services/common-function.service';
import { CheckboxModule } from 'primeng/checkbox';
import { primeNgModules } from '@/importPrimeNg';
import { DRIVER_MASTER_ENDPOINTS, QUICK_CODE_ENDPOINTS, LOCATION_ENDPOINTS, VEHICLE_ENDPOINTS } from '@/apiEndPoint';
import { FleetService } from '@/pages/masterData/fleet/fleet.service';
import { GlobalService } from '@/pages/masterData/global/global.service';
import { TripsheetService } from '../tripsheet.service';
import { AdminService } from '@/pages/masterData/admin/admin.service';

@Component({
  selector: 'app-tripsheet-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule, DropdownModule, CheckboxModule, primeNgModules],
  templateUrl: './tripsheet-form.component.html',
  styleUrl: './tripsheet-form.component.scss'
})

export class TripsheetFormComponent {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  loading = false;
  updateSuccess = false;
  driverOptions: any[] = [];
  vehicleOptions: any[] = [];
  statusOptions: any[] = [];
  locationOptions: any[] = [];
  addEditType: 'Save' | 'Update' = 'Save';
  tabularFieldData: { [key: string]: any[] } = {};
  isReadOnly = false;
  endpoints = {
    vehicle: VEHICLE_ENDPOINTS['GET_ALL'],
    driver: DRIVER_MASTER_ENDPOINTS['GET_ALL'],
    quickCode: QUICK_CODE_ENDPOINTS['GET_ALL'],
    location: LOCATION_ENDPOINTS['GET_ALL']
  };

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private configService: ConfigService,
    private http: HttpClient,
    private commonFunctionService: CommonFunctionService,
    private fleetService: FleetService,
    private quickService: GlobalService,
    private adminService: AdminService,
    private tripsheetService: TripsheetService
  ) { }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      vehicleId: [null, Validators.required],
      driverId: [null, Validators.required],
      fromDate: [null, Validators.required],
      toDate: [null],
      branchId: [null, Validators.required],
    });
    const state = window.history.state;
    if (state && state.row) {
      this.addEditType = 'Update';
      // If editing, fetch detail and patch form
      this.tripsheetService.detailTripsheet(state.row.id, {
        include: {
          vehicle: { select: { id: true, vehicleNumber: true } },
          driver: { select: { id: true, nameCode: true } },
          status: { select: { id: true, codeValue: true } },
          branch: { select: { id: true, nameCode: true } }
        }
      }).subscribe((res: any) => {
        const data = res?.data?.data || {};
        this.editForm.patchValue({
          vehicleId: data.vehicle?.id || null,
          driverId: data.driver?.id || null,
          fromDate: data.fromDate ? new Date(data.fromDate) : null,
          toDate: data.toDate ? new Date(data.toDate) : null,
          branchId: data.branch?.id || null,
        });
      });
    } else {
      this.addEditType = 'Save';
    }
    if (state && state.viewOnly) {
      this.isReadOnly = true;
      this.editForm.disable({ emitEvent: false });
    }
    this.loadDriverOptions();
    this.loadVehicleOptions();
    this.loadLocationOptions();
  }

  onSubmit() {
    if (this.editForm.valid) {
      this.onUpdateTripsheet();
    }
  }

  onCancel() {
    this.router.navigate(['/masterData/fleet/tripsheet']);
  }

  onUpdateTripsheet() {
    if (this.editForm.valid) {
      this.loading = true;
      const id = window?.history?.state?.row?.id;
      const data = {
        vehicleId: this.editForm.value.vehicleId,
        driverId: this.editForm.value.driverId,
        fromDate: this.editForm.value.fromDate,
        toDate: this.editForm.value.toDate,
        branchId: this.editForm.value.branchId
      };
      if (id) {
        this.tripsheetService.updateTripsheet(id, data).subscribe({
          next: (res: any) => {
            this.loading = false;
            this.updateSuccess = true;
            // ✅ API response as-is
            this.utilityService.showSuccess(res?.data?.message || res?.message || 'Tripsheet updated successfully');
            this.router.navigate(['/masterData/fleet/tripsheet']);
          },
          error: (err: any) => {
            this.loading = false;
            this.updateSuccess = false;
            // ✅ API error as-is
            const errorMessage = err?.error?.message || err?.message || 'Failed to update tripsheet.';
            this.utilityService.showError(errorMessage);
          }
        });
      } else {
        this.tripsheetService.addTripsheet(data).subscribe({
          next: (res: any) => {
            this.loading = false;
            this.updateSuccess = true;
            // ✅ API response as-is
            this.utilityService.showSuccess(res?.data?.message || res?.message || 'Tripsheet added successfully');
            this.router.navigate(['/masterData/fleet/tripsheet']);
          },
          error: (err: any) => {
            this.loading = false;
            this.updateSuccess = false;
            // ✅ API error as-is
            const errorMessage = err?.error?.message || err?.message || 'Failed to add tripsheet.';
            this.utilityService.showError(errorMessage);
          }
        });
      }
    }
  }

  loadDriverOptions() {
    this.fleetService.getDriver({
      sortBy: 'nameCode',
      filters:{status:{codeValue:'Available'}},
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.driverOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  loadVehicleOptions() {
    this.fleetService.getVehicle({
      sortBy: 'vehicleNumber',
      sortOrder: 'asc',
      filters: { ownershipType: 'Own', vehicleStatus: { codeValue: 'Available' } }
    }).subscribe((res: any) => {
      this.vehicleOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.vehicleNumber,
        value: item.id
      }));
    });
  }

  loadLocationOptions() {
    this.adminService.getLocation({
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.locationOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  onVehicleDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.vehicle}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'vehicleNumber',
      { sortBy: 'vehicleNumber', sortOrder: 'asc', filters:{ownershipType:'Own', vehicleStatus:{codeValue:'Available'}} }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.vehicleOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.vehicleNumber,
      }));
    });
  }

  onDriverDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.driver}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc', filters:{status:{codeValue:'Available'}} }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.driverOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }

  onLocationDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.location}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.locationOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }

  onStatusDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.quickCode}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'codeValue',
      { filters: { codeType: 'Status' }, sortBy: 'codeValue', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.statusOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.codeValue,
      }));
    });
  }
}




