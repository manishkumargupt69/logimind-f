import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { environment } from 'src/environment/environment';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { UtilityService } from '@/layout/service/utility.service';
import { NetworkService } from '@/pages/master/network/network.service';
import { OrgService } from '@/pages/master/org/org.service';
import { TRIPSHEET_ENDPOINTS } from '@/apiEndPoint';

@Component({
  selector: 'app-empty-trip-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DropdownModule, CalendarModule, ButtonModule, InputTextModule],
  templateUrl: './empty-trip-form.component.html',
  styleUrl: './empty-trip-form.component.scss'
})
export class EmptyTripFormComponent implements OnInit {

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private commonFunctionService = inject(CommonFunctionService);
  private utilityService = inject(UtilityService);
  private networkService = inject(NetworkService);
  private orgService = inject(OrgService);

  emptyTripForm!: FormGroup;
  isSubmitting = false;
  isEditMode = false;
  editId: string = '';

  sourceOptions: any[] = [];
  destinationOptions: any[] = [];
  routeOptions: any[] = [];
  vehicleOptions: any[] = [];

  selectedFrom = '';
  selectedTo = '';
  driverName = '';
  routeKm: number | null = null;

  ngOnInit(): void {
    const nav = this.router.getCurrentNavigation();
    const state = nav?.extras?.state;
    const row = state?.['row'];

    this.emptyTripForm = this.fb.group({
      source: [null, Validators.required],
      destination: [null, Validators.required],
      routeId: [null, Validators.required],
      startDate: [null, Validators.required],
      endDate: [null],
      vehicleId: [null, Validators.required]
    });

    this.loadSourceOptions();
    this.loadDestinationOptions();
    this.loadVehicleOptions();

    if (row) {
      this.isEditMode = true;
      this.editId = row.id;
      this.selectedFrom = row.source || '';
      this.selectedTo = row.destination || '';
      this.driverName = row.driver?.nameCode || '';
      this.routeKm = row.routeKm || null;

      this.emptyTripForm.patchValue({
        source: row.source,
        destination: row.destination,
        routeId: row.routeId,
        startDate: row.startDate ? new Date(row.startDate) : null,
        endDate: row.endDate ? new Date(row.endDate) : null,
        vehicleId: row.vehicleId
      });

      this.loadRouteOptions();
    }
  }

  // Source
  onSourceFilter(event: any): void {
    this.loadSourceOptions(event?.filter ?? '');
  }

  loadSourceOptions(searchTerm: string = ''): void {
    const payload: any = {
      page: 1, limit: 25,
      sortBy: 'branchName', sortOrder: 'asc'
    };
    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) payload.filters = { branchName: { contains: searchTerm } };

    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.sourceOptions = (res?.data?.data || []).map((b: any) => ({
        label: b.branchName,
        value: b.branchName,
        data: b
      }));
    });
  }

  onSourceChange(event: any): void {
    this.selectedFrom = event || '';
    this.emptyTripForm.patchValue({ routeId: null });
    this.routeOptions = [];
    this.routeKm = null;
    if (this.selectedFrom) this.loadRouteOptions();
  }

  // Destination
  onDestinationFilter(event: any): void {
    this.loadDestinationOptions(event?.filter ?? '');
  }

  loadDestinationOptions(searchTerm: string = ''): void {
    const payload: any = {
      page: 1, limit: 25,
      sortBy: 'branchName', sortOrder: 'asc'
    };
    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) payload.filters = { branchName: { contains: searchTerm } };

    this.networkService.getLocation(payload).subscribe((res: any) => {
      this.destinationOptions = (res?.data?.data || []).map((b: any) => ({
        label: b.branchName,
        value: b.branchName,
        data: b
      }));
    });
  }

  onDestinationChange(event: any): void {
    this.selectedTo = event || '';
    this.emptyTripForm.patchValue({ routeId: null });
    this.routeOptions = [];
    this.routeKm = null;
    if (this.selectedTo) this.loadRouteOptions();
  }

  // Route
  onRouteFilter(event: any): void {
    this.loadRouteOptions(event?.filter ?? '');
  }

  loadRouteOptions(searchTerm: string = ''): void {
    const payload: any = {
      sortBy: 'name', sortOrder: 'asc',
      filters: {}
    };
    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) payload.filters = { ...payload.filters, name: { contains: searchTerm } };
    if (this.selectedFrom) payload.filters = { ...payload.filters, fromGeoName: { equals: this.selectedFrom } };
    if (this.selectedTo) payload.filters = { ...payload.filters, toGeoName: { equals: this.selectedTo } };

    this.networkService.getNetworkLeg(payload).subscribe((res: any) => {
      this.routeOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.name,
        value: item.id,
        data: item
      }));
    });
  }

  onRouteChange(event: any): void {
    const selected = this.routeOptions.find(r => r.value === event);
    this.routeKm = selected?.data?.routeKm || null;
  }

  // Vehicle
  onVehicleFilter(event: any): void {
    this.loadVehicleOptions(event?.filter ?? '');
  }

  loadVehicleOptions(searchTerm: string = ''): void {
    const endpoint = environment.baseUrls.api + TRIPSHEET_ENDPOINTS.GET_ALL;
    const payload: any = {
      page: 1, limit: 25,
      sortBy: 'vehicle.vehicleNumber', sortOrder: 'asc',
      filters: { vehicle: { ownershipType: 'Own' }, status: { codeValue: 'Created' } },
      include: {
        vehicle: { select: { vehicleNumber: true, vehicleTypeId: true } },
        driver: { select: { nameCode: true, id: true } },
        status: { select: { codeValue: true } }
      }
    };
    if (searchTerm && searchTerm.length < 2) return;
    if (searchTerm) payload.filters = { ...payload.filters, vehicle: { vehicleNumber: { contains: searchTerm } } };

    this.commonFunctionService.searchDropdown(endpoint, payload).subscribe((res: any) => {
      this.vehicleOptions = (res?.data?.data || []).map((item: any) => ({
        label: item?.vehicle?.vehicleNumber,
        value: item?.vehicleId,
        data: item
      }));
    });
  }

  onVehicleChange(event: any): void {
    const selected = this.vehicleOptions.find(v => v.value === event);
    this.driverName = selected?.data?.driver?.nameCode || '';
  }

  buildPayload(): any {
    const { source, destination, routeId, startDate, endDate, vehicleId } = this.emptyTripForm.value;
    const selectedRoute = this.routeOptions.find(r => r.value === routeId);
    const selectedVehicle = this.vehicleOptions.find(v => v.value === vehicleId);

    const payload: any = {
      transportMode: 'Road',
      vehicleTypeId: selectedVehicle?.data?.vehicle?.vehicleTypeId,
      vehicleId: selectedVehicle?.data?.vehicleId,
      driverId: selectedVehicle?.data?.driver?.id,
      ownershipType: 'Own',
      loadStatus: 'EMPTY',
      tripSheetId: selectedVehicle?.data?.id,
      startDate,
      routeId,
      routeName: selectedRoute?.data?.name,
      routeKm: selectedRoute?.data?.routeKm,
      source,
      destination
    };

    if (endDate) payload.endDate = endDate;
    return payload;
  }

  onSubmit(): void {
    if (this.emptyTripForm.invalid) {
      this.emptyTripForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const payload = this.buildPayload();

    if (this.isEditMode) {
      this.orgService.updateEmptyTrip(this.editId, payload).subscribe({
        next: (res: any) => {
          this.isSubmitting = false;
          this.utilityService.showSuccess(res?.message || 'Empty trip updated successfully');
          this.router.navigate(['/master/org/empty-trip']);
        },
        error: (err: any) => {
          this.isSubmitting = false;
          this.utilityService.showError(err?.error?.message || 'Update failed');
        }
      });
    } else {
      this.orgService.addEmptyTrip(payload).subscribe({
        next: (res: any) => {
          this.isSubmitting = false;
          this.utilityService.showSuccess(res?.message || 'Empty trip created successfully');
          this.router.navigate(['/master/org/empty-trip']);
        },
        error: (err: any) => {
          this.isSubmitting = false;
          this.utilityService.showError(err?.error?.message || 'Failed to create empty trip');
        }
      });
    }
  }

  onCancel(): void {
    this.router.navigate(['/master/org/empty-trip']);
  }
}