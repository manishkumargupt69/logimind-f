import { Component, OnInit } from '@angular/core';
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
import { PartyService } from '@/pages/master/party/party.service';
import { QuickCodeService } from '@/pages/master/quickCode/quick-code.service';
import { NetworkService } from '@/pages/master/network/network.service';
import { OrgService } from '../../org.service';
import {primeNgModules} from '@/importPrimeNg';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';

@Component({
  selector: 'app-tripsheet-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InputTextModule, ButtonModule, DropdownModule, CheckboxModule, primeNgModules, UiLabelPipe],
  templateUrl: './tripsheet-form.component.html',
  styleUrl: './tripsheet-form.component.scss'
})
export class TripsheetFormComponent {
  private utilityService = new UtilityService();
  editForm!: FormGroup;
  loading = false;
  updateSuccess = false;
  driverOptions: any[] = [];
  vehicleOptions: any[] = [];
  statusOptions: any[] = [];
  shipPointOptions: any[] = [];
  addEditType: 'Save' | 'Update' = 'Save';
  tabularFieldData: { [key: string]: any[] } = {};
  isReadOnly = false;
  endpoints = {
    vehicle: 'vehicle/search-vehicle',
    driver: 'driver/search-driver',
    quickCode: 'quick/search-generalCode',
    shipPoint: 'shipPoint/search-shipPoint'
  };

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private configService: ConfigService,
    private http: HttpClient,
    private commonFunctionService: CommonFunctionService,
    private partyService: PartyService,
    private quickService: QuickCodeService,
    private networkService: NetworkService,
    private orgService: OrgService
  ) { }

  ngOnInit(): void {
    this.editForm = this.fb.group({
      vehicleId: [null, Validators.required],
      driverId: [null, Validators.required],
      fromDate: [null, Validators.required],
      toDate: [null],
      statusId: [null, Validators.required],
      shipPointId: [null, Validators.required],
    });
    const state = window.history.state;
    if (state && state.row) {
      this.addEditType = 'Update';
      // If editing, fetch detail and patch form
      this.orgService.detailTripsheet(state.row.id, {
        include: {
          vehicle: { select: { id: true, vehicleNumber: true } },
          driver: { select: { id: true, nameCode: true } },
          status: { select: { id: true, codeValue: true } },
          shipPoint: { select: { id: true, nameCode: true } }
        }
      }).subscribe((res: any) => {
        const data = res?.data?.data || {};
        console.log('Tripsheet detail data:', data , data.vehicle?.vehicleNumber);
        this.editForm.patchValue({
          vehicleId: data.vehicle?.id || null,
          driverId: data.driver?.id || null,
          fromDate: data.fromDate ? new Date(data.fromDate) : null,
          toDate: data.toDate ? new Date(data.toDate) : null,
          statusId: data.status?.id || null,
          shipPointId: data.shipPoint?.id || null,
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
    this.loadStatusOptions();
    this.loadShipPointOptions();
  }


  onSubmit() {
    if (this.editForm.valid) {
      this.onUpdateTripsheet();
    }
  }

  onCancel() {
    this.router.navigate(['/master/org/tripsheet']);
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
        statusId: this.editForm.value.statusId,
        shipPointId: this.editForm.value.shipPointId
      };
      if (id) {
        this.orgService.updateTripsheet(id, data).subscribe({
          next: (res: any) => {
            this.loading = false;
            this.updateSuccess = true;
            // ✅ API response as-is
            this.utilityService.openSnackBar(res?.data?.message || res?.message || 'Tripsheet updated successfully');
            this.router.navigate(['/master/org/tripsheet']);
          },
          error: (err: any) => {
            this.loading = false;
            this.updateSuccess = false;
            // ✅ API error as-is
            const errorMessage = err?.error?.message || err?.message || 'Failed to update tripsheet.';
            this.utilityService.openSnackBar(errorMessage);
          }
        });
      } else {
        this.orgService.addTripsheet(data).subscribe({
          next: (res: any) => {
            this.loading = false;
            this.updateSuccess = true;
            // ✅ API response as-is
            this.utilityService.openSnackBar(res?.data?.message || res?.message || 'Tripsheet added successfully');
            this.router.navigate(['/master/org/tripsheet']);
          },
          error: (err: any) => {
            this.loading = false;
            this.updateSuccess = false;
            // ✅ API error as-is
            const errorMessage = err?.error?.message || err?.message || 'Failed to add tripsheet.';
            this.utilityService.openSnackBar(errorMessage);
          }
        });
      }
    }
  }

  loadDriverOptions() {
    this.partyService.getDriver({
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.driverOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.nameCode,
        value: item.id
      }));
    });
  }

  loadVehicleOptions() {
    this.partyService.getVehicle({
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.vehicleOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.vehicleNumber,
        value: item.id
      }));
    });
  }

  loadStatusOptions() {
    this.quickService.getQuickCode({
      filters: { codeType: 'Status' },
      sortBy: 'codeValue', sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.statusOptions = (res?.data?.data || []).map((item: any) => ({
        label: item.codeValue,
        value: item.id
      }));
      const statusId=this.statusOptions?.find(s=>s?.label==='Created')?.value;
      if(statusId && !this.editForm.controls['statusId'].value){
        this.editForm.controls['statusId']?.setValue(statusId);
      }
    });
  }

  loadShipPointOptions() {
    this.networkService.getShipPoint({
      sortBy: 'nameCode',
      sortOrder: 'asc'
    }).subscribe((res: any) => {
      this.shipPointOptions = (res?.data?.data || []).map((item: any) => ({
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
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.vehicleOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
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
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.driverOptions = arr.map((s: any) => ({
        value: s.id,
        label: s.nameCode,
      }));
    });
  }

  onShipPointDropdownTypeahead(event: any) {
    const searchTerm = event?.filter ?? '';
    const endpoint = `${environment.baseUrls.api}${this.endpoints.shipPoint}`;
    this.commonFunctionService.typeaheadDropdown(
      endpoint,
      searchTerm,
      'nameCode',
      { sortBy: 'nameCode', sortOrder: 'asc' }
    ).subscribe((res: any) => {
      const arr = res?.data?.data || [];
      this.shipPointOptions = arr.map((s: any) => ({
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