import { Component, OnInit, inject, OnDestroy, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { TextareaModule } from 'primeng/textarea';
import { DropdownModule } from 'primeng/dropdown';
import { DialogModule } from 'primeng/dialog';
import { UtilityService } from '@/layout/service/utility.service';
import { FleetOperationsService } from '../../fleet-operations.service';
import { TripAdvanceRequestService } from '../trip-advance-request.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { FileUploadComponent, FileUploadConfig, DropdownOptionsConfig } from '@/shared/components/file-upload';
import { environment } from 'src/environment/environment';
import { QUICK_CODE_ENDPOINTS, DOCUMENT_TYPE_ENDPOINTS } from '@/apiEndPoint';

const RETURN_ROUTE = '/operations/fleet-operations/trip-advance-request';

@Component({
  selector: 'app-trip-advance-request-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    LazyDropdownComponent,
    InputTextModule,
    InputNumberModule,
    ButtonModule,
    CheckboxModule,
    TextareaModule,
    DropdownModule,
    DialogModule,
    FileUploadComponent
  ],
  templateUrl: './trip-advance-request-form.component.html',
})
export class TripAdvanceRequestFormComponent implements OnInit, OnDestroy, OnChanges {
  private fb = inject(FormBuilder);
  private utilityService = inject(UtilityService);
  private fleetOperationsService = inject(FleetOperationsService);
  private tripAdvanceRequestService = inject(TripAdvanceRequestService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private destroy$ = new Subject<void>();
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  tripAdvanceForm!: FormGroup;
  tripDetails: any = null;
  budgetDetails: any = {
    advance: 0,
    fuel: 0,
    fuelLtr: 0,
    other: 0,
    alreadyGivenAdvance: 0,
    alreadyGivenFuel: 0,
    alreadyGivenFuelLtr: 0,
    alreadyGivenOther: 0,
    unsettledAdvance: 0,
    unsettledFuel: 0,
    unsettledFuelLtr: 0,
    unsettledOther: 0,
    unsettledAmount: 0
  };
  showDetails = true;
  isHSDSelected = false;
  isSubmitting = false;
  subAdvanceTypes: any[] = [];
  advanceTypes: any[] = [];
  hsdSources: any[] = [];

  toggleDetails(): void {
    this.showDetails = !this.showDetails;
  }

  uploadedFiles: any[] = [];
  displayDocumentArray: any[] = [];

  fileUploadConfig: FileUploadConfig = {
    maxFileSize: 10,
    allowedFileTypes: ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png', '.xlsx', '.xls'],
    multipleFiles: true,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    viewMode: 'both',
    groupByDocumentType: true
  };


  documentTypeOptionsConfig: any = {
    apiUrl: environment.baseUrls.api + DOCUMENT_TYPE_ENDPOINTS.GET_ALL,
    payload: {
      filters: { documentType: { codeValue: 'Trip Advance Request' } },
      sortBy: 'category',
      sortOrder: 'asc'
    },
    labelField: 'category',
    valueField: 'id'
  };

  @Input() editId: string | null = null;
  @Input() isViewMode = false;
  isEditMode = false;
  selectedVehicleOption: any = null;

  showNoTripDialog = false;

  vendorPayload: any = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    include: {
      vendorTypes: { include: { type: { select: { codeValue: true } } } },
      status: { select: { codeValue: true } }
    },
    filters: { status: { codeValue: 'Approved' } }
  };

  endpoints = this.tripAdvanceRequestService.dropdownEndpoints;
  selectedAdvanceTypeOption: any = null;
  selectedHsdSourceOption: any = null;
  selectedVendorOption: any = null;

  readonly advanceTypeTransform = (res: any) => {
    return (res?.data?.data || []).map((item: any) => ({
      id: item.id,
      codeValue: item.advanceType?.codeValue || '',
      subAdvTypes: item.subAdvTypes || []
    }));
  };

  get advanceTypePayload(): any {
    return {
      include: { advanceType: true, subAdvTypes: true },
      sortBy: 'createdAt',
      sortOrder: 'desc'
    };
  }

  get hsdSourcePayload(): any {
    return {
      filters: { codeType: { equals: 'HSDSource' } },
      sortBy: 'codeValue',
      sortOrder: 'asc',
      select: { id: true, codeValue: true }
    };
  }

  ngOnInit(): void {
    this.initForm();
    const state = window.history.state;

    if (state?.row?.id) {
      this.editId = state.row.id;
      this.isViewMode = state.viewMode === true;
    }

    if (this.editId) {
      this.isEditMode = !this.isViewMode;
      this.loadDetail(this.editId);
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isViewMode'] && !changes['isViewMode'].firstChange) {
      this.isViewMode = changes['isViewMode'].currentValue;
      this.isEditMode = !this.isViewMode;
      if (this.isViewMode && this.tripAdvanceForm) {
        this.tripAdvanceForm.disable();
      } else if (!this.isViewMode && this.tripAdvanceForm) {
        this.tripAdvanceForm.enable();
      }
    }

    if (changes['editId'] && !changes['editId'].firstChange) {
      const newId = changes['editId'].currentValue;
      this.editId = newId;
      this.isEditMode = !this.isViewMode;
      if (newId) {
        this.loadDetail(newId);
      } else {
        if (this.tripAdvanceForm) {
          this.tripAdvanceForm.reset();
        }
      }
    }
  }

  private initForm(): void {
    this.tripAdvanceForm = this.fb.group({
      vehicleId: [null, Validators.required],
      advanceRequestId: [null, Validators.required],
      hsdSourceId: [null],
      vendorId: [null],
      hsdLtr: [null],
      advancePurposeId: [null, Validators.required],
      advanceAmount: [null, [Validators.required, Validators.min(1)]],
      remarks: [''],
      isPriority: [false]
    });
  }

  loadDetail(id: string): void {
    const payload = {
      include: {
        attachments: true,
        vehicle: { select: { vehicleNumber: true, id: true, gpsLastLocation: true, gpsLastLocationTime: true } },
        advanceType: { include: { advanceType: true, subAdvTypes: true } },
        advancePurpose: true,
        hsdSource: true,
        fuelType: true,
        fuelVendor: true,
        status: true,
        trip: {
          include: {
            status: true,
            hsdSource: true,
            tripSheet: {
              include: {
                fromLocation: true,
                toLocation: true,
                customer: true,
                status: true
              }
            }
          }
        }
      }
    };
    this.tripAdvanceRequestService.detailTripAdvance(id, payload)
      .subscribe({
        next: (res: any) => {
          let data = res?.data?.data || res?.data || {};
          if (Array.isArray(data)) {
            data = data[0] || {};
          }
          this.patchForm(data);
        }
      });
  }

  patchForm(data: any): void {
    // 1. Prepare selected option data for dropdowns first
    this.selectedVehicleOption = data.vehicle ? { ...data.vehicle } : null;

    if (data.trip) {
      this.tripDetails = {
        ...data.trip,
        fleetTraffic: data.fleetTrafficName || data.trip?.fleetTraffic,
        fleetTrafficId: data.fleetTrafficId || data.trip?.fleetTrafficId,
        fleetTrafficName: data.fleetTrafficName || data.trip?.fleetTrafficName,
        fleetSupervisorId: data.fleetSupervisorId,
        fleetSupervisorName: data.fleetSupervisorName,
        fuelCityId: data.fuelCityId || data.trip?.fuelCityId || null,
        customerId: data.customerId || data.trip?.customerId || data.trip?.tripSheet?.customerId || data.trip?.tripSheet?.customer?.id || null,
        customerName: data.customerName || data.trip?.customerName || data.trip?.tripSheet?.customer?.name || data.trip?.tripSheet?.customer?.nameCode || null,
        driverId: data.driverId || data.trip?.driverId || data.trip?.driver?.id || null,
        driverCode: data.driverCode || data.trip?.driverCode || data.trip?.driver?.code || data.trip?.driver?.driverCode || null,
        driverName: data.driverName || data.trip?.driverName || data.trip?.driver?.name || data.trip?.driver?.nameCode || data.trip?.driver?.driverName || null,
        driverMobile: data.driverMobile || data.trip?.driverMobile || data.trip?.driver?.mobile || data.trip?.driverContact || null,
        driverContact: data.driverMobile || data.trip?.driverContact || data.driver?.mobile,
        driver: data.driver || data.trip?.driver,
        routeName: data.trip?.routeName || (data.tripLoadFrom && data.tripLoadTo ? `${data.tripLoadFrom} - ${data.tripLoadTo}` : ''),
        fromLocation: data.tripLoadFrom || data.trip?.fromLocation || data.trip?.tripSheet?.fromLocation,
        toLocation: data.tripLoadTo || data.trip?.toLocation || data.trip?.tripSheet?.toLocation,
        tripCategory: data.tripCategory ? { codeValue: data.tripCategory } : data.trip?.tripCategory,
        status: data.tripStatus ? { codeValue: data.tripStatus } : data.trip?.status,
        tripNumber: data.tripNumber || data.trip?.tripNumber,
        gpsLocation: data.gpsLocation || data.trip?.gpsLocation || data.vehicle?.gpsLastLocation || null,
        gpsDateTime: data.gpsLocationDateTime || data.trip?.gpsLocationDateTime || data.trip?.gpsDateTime || data.vehicle?.gpsLastLocationTime || null,
        startKm: data.vehicle?.initialKm || data.trip?.vehicle?.initialKm || data.trip?.initialKM || data.trip?.tripSheet?.initialKM || data.trip?.tripSheet?.initialKm || data.trip?.tripSheet?.startKm || data.trip?.startKm || data.trip?.initialKm || null,
        kmsTillNow: data.vehicle?.totalKilometer || data.trip?.vehicle?.totalKilometer || data.trip?.totalKilometer || data.trip?.tripSheet?.totalKilometer || data.trip?.tripSheet?.kmsTillNow || data.trip?.kmsTillNow || null,
        tripSheet: data.tripSheetStartDate ? {
          tripSheetNumber: data.tripSheetNumber || data.trip?.tripSheet?.tripSheetNumber || 'N/A',
          startDate: data.tripSheetStartDate,
          fromDate: data.tripSheetStartDate,
          lastTrip: data.lastTrip || data.trip?.tripSheet?.lastTrip,
          lastTripNumber: data.lastTripNumber || data.trip?.tripSheet?.lastTripNumber,
          status: data.tripSheetStatus || data.trip?.tripSheet?.status,
          startKm: data.vehicle?.initialKm || data.trip?.vehicle?.initialKm || data.trip?.initialKM || data.trip?.tripSheet?.initialKM || data.trip?.tripSheet?.initialKm || data.trip?.tripSheet?.startKm || data.trip?.startKm || null,
          kmsTillNow: data.vehicle?.totalKilometer || data.trip?.vehicle?.totalKilometer || data.trip?.totalKilometer || data.trip?.tripSheet?.totalKilometer || data.trip?.tripSheet?.kmsTillNow || data.trip?.kmsTillNow || null
        } : data.trip?.tripSheet
      };
    }

    if (data.advanceTypeId) {
      this.selectedAdvanceTypeOption = {
        id: data.advanceTypeId,
        codeValue: data.advanceType?.advanceType?.codeValue || '',
        subAdvTypes: data.advanceType?.subAdvTypes || []
      };
    } else {
      this.selectedAdvanceTypeOption = null;
    }

    const hsdSource = data.hsdSource || data.fuelType || data.trip?.hsdSource;
    const hsdSourceId = data.hsdSourceId || data.fuelTypeId || data.trip?.hsdSourceId;
    if (hsdSourceId && hsdSource) {
      this.selectedHsdSourceOption = { ...hsdSource, id: hsdSourceId };
    } else {
      this.selectedHsdSourceOption = null;
    }

    if (data.fuelVendorId && data.fuelVendor) {
      this.selectedVendorOption = { ...data.fuelVendor, id: data.fuelVendorId };
    } else {
      this.selectedVendorOption = null;
    }

    // 2. Patch the form controls with all the data
    this.tripAdvanceForm.patchValue({
      vehicleId: data.vehicleId || null,
      advanceRequestId: data.advanceTypeId || null,
      hsdSourceId: hsdSourceId || null,
      vendorId: data.fuelVendorId || null,
      hsdLtr: data.hsdLtr || null,
      advancePurposeId: data.advancePurposeId || null,
      advanceAmount: data.advanceAmount || null,
      remarks: data.remarks || '',
      isPriority: data.priority || false
    }, { emitEvent: false });

    // Map attachments/documents
    if (data.attachments && Array.isArray(data.attachments)) {
      this.displayDocumentArray = data.attachments;
    } else if (data.documents && Array.isArray(data.documents)) {
      this.displayDocumentArray = data.documents;
    } else {
      this.displayDocumentArray = [];
    }

    // 3. Trigger dependent logic handlers now that all data is in place
    if (data.advanceTypeId) {
      this.onAdvanceRequestChange(data.advanceTypeId);
    }
    if (hsdSourceId) {
      this.onHsdSourceChange(hsdSourceId);
    }
    if (data.vehicleId) {
      if (this.isEditMode || this.isViewMode) {
        // Initialize budgetDetails with saved values from database record as baseline
        const advance = data.budgetedCash || 0;
        const fuel = data.budgetedDiesel || 0;
        const fuelLtr = data.budgetedDieselLtr || data.budgetedHSDLtr || 0;
        const other = data.otherCashAdvance || 0;
        const alreadyGivenAdvance = data.advDisbursedAmount || data.advanceGivenCash || 0;
        const alreadyGivenFuel = data.advHSDDisbursedAmount || data.advHSDDisbursed || 0;
        const alreadyGivenFuelLtr = data.advHSDDisbursed || data.advHSDLtrDisbursed || data.givenDieselLtr || 0;
        const alreadyGivenOther = data.otherGivenCash || data.otherCashGiven || data.alreadyGivenOther || 0;

        this.budgetDetails = {
          advance,
          fuel,
          fuelLtr,
          other,
          alreadyGivenAdvance,
          alreadyGivenFuel,
          alreadyGivenFuelLtr,
          alreadyGivenOther,
          unsettledAdvance: data.unsettledCash || data.unsettledAdvance || 0,
          unsettledFuel: data.unsettledDiesel || data.unsettledFuel || 0,
          unsettledFuelLtr: data.unsettledDieselLtr || data.unsettledFuelLtr || 0,
          unsettledOther: data.unsettledOtherCash || data.unsettledOther || 0,
          unsettledAmount: data.balanceAmount || 0
        };
      } else {
        this.onVehicleChange(data.vehicleId);
      }
    }

    if (this.isViewMode) {
      this.tripAdvanceForm.disable();
    }
  }

  onVehicleChange(vehicleId: any): void {
    if (!vehicleId) {
      this.tripDetails = null;
      this.budgetDetails = {
        advance: 0,
        fuel: 0,
        other: 0,
        alreadyGivenAdvance: 0,
        alreadyGivenFuel: 0,
        alreadyGivenOther: 0,
        unsettledAdvance: 0,
        unsettledFuel: 0,
        unsettledOther: 0,
        unsettledAmount: 0
      };
      return;
    }

    const fetchAllData = (filters: any = {}) => {
      this.fleetOperationsService.getTripDetailsByVehicle(vehicleId, filters, {
        fromLocation: true,
        toLocation: true,
        driver: true,
        fleetSupervisor: true,
        tripSheet: {
          include: {
            fromLocation: true,
            toLocation: true,
            customer: true,
            status: true
          }
        },
        vehicle: {
          include: {
            fleetTraffic: {
              include: {
                fleetSupervisor: true
              }
            }
          }
        }
      }).pipe(
        takeUntil(this.destroy$),
        catchError(() => of(null))
      ).subscribe({
        next: (tripRes: any) => {
          const tripRecords = tripRes?.data?.data || tripRes?.data || [];
          if (tripRecords.length > 0) {
            const trip = tripRecords[0];
            this.tripDetails = {
              ...trip,
              customerId: trip.customerId || trip.tripSheet?.customerId || trip.tripSheet?.customer?.id || null,
              customerName: trip.customerName || trip.tripSheet?.customer?.name || trip.tripSheet?.customer?.nameCode || null,
              driverId: trip.driverId || trip.driver?.id || null,
              driverCode: trip.driver?.code || trip.driverCode || trip.driver?.driverCode || null,
              driverName: trip.driver?.name || trip.driver?.nameCode || trip.driverName || trip.driver?.driverName || null,
              driverMobile: trip.driver?.mobile || trip.driverMobile || trip.driverContact || null,
              fleetSupervisorId: trip.fleetSupervisor?.id || trip.vehicle?.fleetTraffic?.fleetSupervisor?.id || trip.fleetSupervisorId || null,
              fleetSupervisorName: trip.fleetSupervisorName || trip.vehicle?.fleetSupervisor || trip.vehicle?.fleetTraffic?.fleetSupervisor?.nameCode || trip.fleetSupervisor?.nameCode || '',
              fleetTraffic: trip.fleetTraffic || trip.vehicle?.fleetTraffic?.fleetTrafficName || '',
              fromLocation: trip.source || trip.fromLocation || trip.tripSheet?.fromLocation || null,
              toLocation: trip.destination || trip.toLocation || trip.tripSheet?.toLocation || null,
              tripLoadFrom: trip.source || trip.tripLoadFrom || trip.fromLocation?.nameCode || trip.fromLocation || trip.tripSheet?.fromLocation?.nameCode || trip.tripSheet?.fromLocation || null,
              tripLoadTo: trip.destination || trip.tripLoadTo || trip.toLocation?.nameCode || trip.toLocation || trip.tripSheet?.toLocation?.nameCode || trip.tripSheet?.toLocation || null,
              lastTrip: trip.lastTrip || trip.tripSheet?.lastTrip || null,
              lastTripNumber: trip.lastTripNumber || trip.tripSheet?.lastTripNumber || null,
              routeName: trip.routeName || (trip.source && trip.destination ? `${trip.source} - ${trip.destination}` : '') || (trip.tripSheet?.fromLocation && trip.tripSheet?.toLocation ? `${trip.tripSheet.fromLocation.nameCode || trip.tripSheet.fromLocation} - ${trip.tripSheet.toLocation.nameCode || trip.tripSheet.toLocation}` : ''),
              gpsLocation: trip.gpsLocation || trip.vehicle?.gpsLastLocation || null,
              gpsDateTime: trip.gpsDateTime || trip.gpsLocationDateTime || trip.vehicle?.gpsLastLocationTime || null,
              startKm: trip.vehicle?.initialKm || trip.initialKM || trip.tripSheet?.initialKM || trip.tripSheet?.initialKm || trip.tripSheet?.startKm || trip.startKm || trip.initialKm || null,
              kmsTillNow: trip.vehicle?.totalKilometer || trip.totalKilometer || trip.tripSheet?.totalKilometer || trip.tripSheet?.kmsTillNow || trip.kmsTillNow || null
            };

            const vNum = trip.vehicleNumber || trip.vehicle?.vehicleNumber || 'N/A';
            const tNum = trip.tripNumber || trip.tripNo || 'N/A';
            const budget$ = this.tripAdvanceRequestService.getBudgetAssignment(vNum, tNum).pipe(catchError(() => of(null)));
            const unsettled$ = this.tripAdvanceRequestService.getUnsettledAdvance(vNum).pipe(catchError(() => of(null)));

            forkJoin({ budget: budget$, unsettled: unsettled$ })
              .pipe(takeUntil(this.destroy$))
              .subscribe({
                next: (res: any) => {
                  let budgetData = res.budget?.data?.data || res.budget?.data || res.budget || {};
                  if (Array.isArray(budgetData)) {
                    budgetData = budgetData[0] || {};
                  }
                  const advance = budgetData.budgetAmount !== undefined ? budgetData.budgetAmount
                    : (budgetData.advance !== undefined ? budgetData.advance
                      : (budgetData.budgetedCash !== undefined ? budgetData.budgetedCash : 0));
                  const fuel = budgetData.budgetedHSDAmount !== undefined ? budgetData.budgetedHSDAmount
                    : (budgetData.fuel !== undefined ? budgetData.fuel
                      : (budgetData.budgetedDiesel !== undefined ? budgetData.budgetedDiesel : 0));
                  const fuelLtr = budgetData.budgetedHSD !== undefined ? budgetData.budgetedHSD
                    : (budgetData.budgetedHSDLtr !== undefined ? budgetData.budgetedHSDLtr
                      : (budgetData.budgetedDieselLtr !== undefined ? budgetData.budgetedDieselLtr
                        : (budgetData.budgetedHsdLtr !== undefined ? budgetData.budgetedHsdLtr : 0)));
                  const other = budgetData.otherCashAdvance !== undefined ? budgetData.otherCashAdvance
                    : (budgetData.other !== undefined ? budgetData.other : 0);
                  const alreadyGivenAdvance = budgetData.advDisbursedAmount !== undefined ? budgetData.advDisbursedAmount
                    : (budgetData.alreadyGivenAdvance !== undefined ? budgetData.alreadyGivenAdvance
                      : (budgetData.advanceGivenCash !== undefined ? budgetData.advanceGivenCash : 0));
                  const alreadyGivenFuel = budgetData.advHSDDisbursedAmount !== undefined ? budgetData.advHSDDisbursedAmount
                    : (budgetData.alreadyGivenFuel !== undefined ? budgetData.alreadyGivenFuel
                      : (budgetData.fuelGiven !== undefined ? budgetData.fuelGiven : 0));
                  const alreadyGivenFuelLtr = budgetData.advHSDDisbursed !== undefined ? budgetData.advHSDDisbursed
                    : (budgetData.alreadyGivenFuelLtr !== undefined ? budgetData.alreadyGivenFuelLtr
                      : (budgetData.advHSDLtrDisbursed !== undefined ? budgetData.advHSDLtrDisbursed : 0));
                  const alreadyGivenOther = budgetData.alreadyGivenOther !== undefined ? budgetData.alreadyGivenOther
                    : (budgetData.otherGivenCash !== undefined ? budgetData.otherGivenCash
                      : (budgetData.otherCashGiven !== undefined ? budgetData.otherCashGiven : 0));

                  let unsettledData = res.unsettled?.data || res.unsettled || {};
                  if (Array.isArray(unsettledData)) {
                    unsettledData = unsettledData[0] || {};
                  }
                  const unsettledAdvance = unsettledData.budgetAmount !== undefined ? unsettledData.budgetAmount
                    : (unsettledData.advReqAmount !== undefined ? unsettledData.advReqAmount
                      : (unsettledData.unsettledCash !== undefined ? unsettledData.unsettledCash
                        : (unsettledData.unsettledAdvance !== undefined ? unsettledData.unsettledAdvance
                          : (unsettledData.advance !== undefined ? unsettledData.advance : 0))));
                  const unsettledFuel = unsettledData.budgetedHSDAmount !== undefined ? unsettledData.budgetedHSDAmount
                    : (unsettledData.advReqHSDAmount !== undefined ? unsettledData.advReqHSDAmount
                      : (unsettledData.unsettledDiesel !== undefined ? unsettledData.unsettledDiesel
                        : (unsettledData.unsettledFuel !== undefined ? unsettledData.unsettledFuel
                          : (unsettledData.fuel !== undefined ? unsettledData.fuel : 0))));
                  const unsettledFuelLtr = unsettledData.budgetedHSD !== undefined ? unsettledData.budgetedHSD
                    : (unsettledData.unsettledDieselLtr !== undefined ? unsettledData.unsettledDieselLtr
                      : (unsettledData.unsettledFuelLtr !== undefined ? unsettledData.unsettledFuelLtr
                        : (unsettledData.unsettledHsdLtr !== undefined ? unsettledData.unsettledHsdLtr : 0)));
                  const unsettledOther = unsettledData.unsettledOther !== undefined ? unsettledData.unsettledOther
                    : (unsettledData.unsettledOtherCash !== undefined ? unsettledData.unsettledOtherCash
                      : (unsettledData.other !== undefined ? unsettledData.other : 0));

                  this.budgetDetails = {
                    advance,
                    fuel,
                    fuelLtr,
                    other,
                    alreadyGivenAdvance,
                    alreadyGivenFuel,
                    alreadyGivenFuelLtr,
                    alreadyGivenOther,
                    unsettledAdvance,
                    unsettledFuel,
                    unsettledFuelLtr,
                    unsettledOther,
                    unsettledAmount: unsettledAdvance + unsettledFuel + unsettledOther
                  };
                }
              });

          } else {
            if ('endDate' in filters) {
              fetchAllData({});
              return;
            } else {
              this.tripDetails = null;
              this.showNoTripDialog = true;
            }
          }
        },
        error: () => {
          this.utilityService.showError(this.t('errorMessages.failedToFetchTripDetails', 'Failed to fetch details.'));
        }
      });
    };

    fetchAllData({ startDate: { not: null }, endDate: { equals: null } });
  }

  onAdvanceTypeSelect(option: any): void {
    this.selectedAdvanceTypeOption = option;
    this.subAdvanceTypes = option?.subAdvTypes || [];
    this.onAdvanceRequestChange(option);
  }

  onAdvanceRequestChange(optionOrId: any): void {
    const option = typeof optionOrId === 'string'
      ? (this.selectedAdvanceTypeOption?.id === optionOrId ? this.selectedAdvanceTypeOption : null)
      : optionOrId;

    this.subAdvanceTypes = option?.subAdvTypes || [];

    const advancePurposeControl = this.tripAdvanceForm.get('advancePurposeId');

    if (this.tripAdvanceForm.get('advanceRequestId')?.dirty) {
      advancePurposeControl?.setValue(null);
      advancePurposeControl?.markAsUntouched();
    }

    this.onAdvancePurposeChange(advancePurposeControl?.value);
  }

  onAdvancePurposeChange(purposeId: any): void {
    const selectedSub = this.subAdvanceTypes.find(sub => sub.id === purposeId);
    const subAdvTypeLabel = selectedSub?.subAdvType?.toUpperCase() || '';

    const hsdSourceControl = this.tripAdvanceForm.get('hsdSourceId');
    const vendorControl = this.tripAdvanceForm.get('vendorId');
    const hsdLitersControl = this.tripAdvanceForm.get('hsdLtr');
    const advanceAmountControl = this.tripAdvanceForm.get('advanceAmount');

    if (subAdvTypeLabel === 'HSD') {
      this.isHSDSelected = true;
      hsdSourceControl?.setValidators(Validators.required);
      vendorControl?.setValidators(Validators.required);
      hsdLitersControl?.setValidators([Validators.required, Validators.min(1)]);
      if (!this.isViewMode) {
        advanceAmountControl?.disable();
      }
      if (!hsdSourceControl?.value) {
        if (!this.isViewMode) vendorControl?.disable();
      }
    } else {
      this.isHSDSelected = false;
      hsdSourceControl?.clearValidators();
      vendorControl?.clearValidators();
      hsdLitersControl?.clearValidators();
      if (!this.isViewMode) {
        advanceAmountControl?.enable();
      }
      if (this.tripAdvanceForm.get('advancePurposeId')?.dirty) {
        this.tripAdvanceForm.patchValue({ hsdSourceId: null, vendorId: null, hsdLtr: null });
      }
      if (!this.isViewMode) vendorControl?.enable();
    }

    hsdSourceControl?.updateValueAndValidity();
    vendorControl?.updateValueAndValidity();
    hsdLitersControl?.updateValueAndValidity();
    advanceAmountControl?.updateValueAndValidity();
  }

  onHsdSourceSelect(option: any): void {
    this.selectedHsdSourceOption = option;
    this.onHsdSourceChange(option);
  }

  onHsdSourceChange(optionOrId: any): void {
    const vendorControl = this.tripAdvanceForm.get('vendorId');

    if (this.tripAdvanceForm.get('hsdSourceId')?.dirty) {
      vendorControl?.setValue(null);
      vendorControl?.markAsUntouched();
    }

    const sourceId = typeof optionOrId === 'string' ? optionOrId : optionOrId?.id;

    if (sourceId) {
      if (!this.isViewMode) vendorControl?.enable();
      const selectedSource = typeof optionOrId === 'string'
        ? (this.selectedHsdSourceOption?.id === sourceId ? this.selectedHsdSourceOption : null)
        : optionOrId;

      const sourceCodeValue = selectedSource?.codeValue || '';

      this.vendorPayload = {
        sortBy: 'nameCode',
        sortOrder: 'asc',
        include: {
          vendorTypes: { include: { type: { select: { codeValue: true } } } },
          status: { select: { codeValue: true } }
        },
        filters: {
          vendorTypes: { some: { type: { codeValue: sourceCodeValue } } },
          status: { codeValue: 'Approved' }
        }
      };
    } else {
      if (!this.isViewMode) vendorControl?.disable();
      this.vendorPayload = {
        sortBy: 'nameCode',
        sortOrder: 'asc',
        include: {
          vendorTypes: { include: { type: { select: { codeValue: true } } } },
          status: { select: { codeValue: true } }
        },
        filters: { status: { codeValue: 'Approved' } }
      };
    }
  }

  onNoTripDialogClose(): void {
    this.showNoTripDialog = false;
    this.router.navigate(["/operations/fleet-operations/trip-advance-request/form"]);
  }

  onCancel(): void {
    this.router.navigate([RETURN_ROUTE]);
  }

  onReset(): void {
    this.tripAdvanceForm.reset({
      vehicleId: null,
      advanceRequestId: null,
      hsdSourceId: null,
      vendorId: null,
      hsdLtr: null,
      advancePurposeId: null,
      advanceAmount: null,
      remarks: '',
      isPriority: false
    });
    this.tripDetails = null;
    this.budgetDetails = {
      advance: 0,
      fuel: 0,
      fuelLtr: 0,
      other: 0,
      alreadyGivenAdvance: 0,
      alreadyGivenFuel: 0,
      alreadyGivenFuelLtr: 0,
      alreadyGivenOther: 0,
      unsettledAdvance: 0,
      unsettledFuel: 0,
      unsettledFuelLtr: 0,
      unsettledOther: 0,
      unsettledAmount: 0
    };
    this.isHSDSelected = false;
    this.subAdvanceTypes = [];
    this.selectedVehicleOption = null;
    this.selectedAdvanceTypeOption = null;
    this.selectedHsdSourceOption = null;
    this.selectedVendorOption = null;
    this.uploadedFiles = [];
    this.displayDocumentArray = [];
  }

  onFilesChange(files: any[]) {
    const newFiles = files.filter(f => f && f.originalFile);
    if (newFiles && newFiles.length) { this.uploadedFiles = newFiles; }
  }
  onFilePreview(file: any) { }
  onFileDownload(file: any) { }
  onFileDelete(fileId: string) { }

  onVendorSelect(vendor: any): void {
    this.selectedVendorOption = vendor || null;
  }

  onSubmit(isSubmitAction: boolean = false): void {
    if (this.tripAdvanceForm.invalid || !this.tripDetails) {
      this.tripAdvanceForm.markAllAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.fillAllRequiredFieldsTrip', 'Please fill all required fields and ensure a valid trip exists.'));
      return;
    }

    this.isSubmitting = true;
    const formValue = this.tripAdvanceForm.getRawValue();
    const vehicleNumber = this.tripDetails?.vehicleNumber || this.tripDetails?.vehicle?.vehicleNumber || 'N/A';

    const payload: any = {
      vehicleNumber,
      vehicleId: formValue.vehicleId,
      advanceTypeId: formValue.advanceRequestId,
      advancePurposeId: formValue.advancePurposeId,
      advanceAmount: formValue.advanceAmount || 0,
      tripId: this.tripDetails?.id,
      tripNumber: this.tripDetails?.tripNumber || this.tripDetails?.tripNo,
      customerId: this.tripDetails?.customerId || null,
      customerName: this.tripDetails?.customerName || null,
      tripCategory: this.tripDetails?.tripCategory?.codeValue || this.tripDetails?.tripCategory || null,
      driverId: this.tripDetails?.driverId || null,
      driverCode: this.tripDetails?.driverCode || null,
      driverName: this.tripDetails?.driverName || null,
      driverMobile: this.tripDetails?.driverMobile || null,
      hsdSourceId: formValue.hsdSourceId || null,
      fuelVendorId: formValue.vendorId || null,
      fuelCityId: this.selectedVendorOption?.cityId || this.tripDetails?.fuelCityId || null,
      fuelTypeId: formValue.hsdSourceId || null,
      fleetTrafficId: this.tripDetails?.fleetTrafficId || null,
      fleetTrafficName: this.tripDetails?.fleetTraffic || null,
      fleetSupervisorId: this.tripDetails?.fleetSupervisorId || null,
      fleetSupervisorName: this.tripDetails?.fleetSupervisorName || null,
      tripLoadFrom: this.tripDetails?.tripLoadFrom || this.tripDetails?.tripSheet?.fromLocation?.nameCode || this.tripDetails?.tripSheet?.fromLocation || this.tripDetails?.fromLocation || null,
      tripLoadTo: this.tripDetails?.tripLoadTo || this.tripDetails?.tripSheet?.toLocation?.nameCode || this.tripDetails?.tripSheet?.toLocation || this.tripDetails?.toLocation || null,
      tripStatus: this.tripDetails?.status?.codeValue || this.tripDetails?.status || null,
      tripSheetStatus: this.tripDetails?.tripSheet?.status?.codeValue || this.tripDetails?.tripSheet?.status || null,
      hsdLtr: formValue.hsdLtr || 0,
      budgetedCash: this.budgetDetails?.advance || 0,
      budgetedDiesel: this.budgetDetails?.fuel || 0,
      advanceGivenCash: this.budgetDetails?.alreadyGivenAdvance || 0,
      advDisbursedAmount: this.budgetDetails?.alreadyGivenAdvance || 0,
      advHSDDisbursed: this.budgetDetails?.alreadyGivenFuelLtr || 0,
      advHSDDisbursedAmount: this.budgetDetails?.alreadyGivenFuel || 0,
      otherCashAdvance: this.budgetDetails?.other || 0,
      otherGivenCash: this.budgetDetails?.alreadyGivenOther || 0,
      unsettledCash: this.budgetDetails?.unsettledAdvance || 0,
      unsettledDiesel: this.budgetDetails?.unsettledFuel || 0,
      unsettledOther: this.budgetDetails?.unsettledOther || 0,
      balanceAmount: this.budgetDetails?.unsettledAmount || 0,
      remarks: formValue.remarks || '',
      priority: formValue.isPriority || false
    };

    payload.submit = isSubmitAction;

    const formData = new FormData();
    formData.append('data', JSON.stringify(payload));
    this.uploadedFiles.length && (this.uploadedFiles || []).forEach((item) => {
      const uniqueId = item.id;
      const meta = { ...item, uniqueId };
      if (item.originalFile instanceof File) {
        const fileName = item.originalFile.name;
        formData.append('files', item.originalFile, `${uniqueId}_${fileName}`);
      }
      formData.append('filesMeta', JSON.stringify(meta));
    });

    const request$ = this.isEditMode && this.editId
      ? this.tripAdvanceRequestService.updateTripAdvanceRequest(this.editId, formData)
      : this.tripAdvanceRequestService.addTripAdvanceRequest(formData);

    request$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(
          this.isEditMode ? this.t('info.tripAdvanceUpdated', 'Trip Advance Request updated successfully.') : this.t('info.tripAdvanceSubmitted', 'Trip Advance Request submitted successfully.')
        );
        this.isSubmitting = false;
        setTimeout(() => this.router.navigate([RETURN_ROUTE]), 1000);
      },
      error: () => {
        this.utilityService.showError(this.t('errorMessages.failedToSubmitTripAdvance', 'Failed to submit Trip Advance Request.'));
        this.isSubmitting = false;
      }
    });
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}