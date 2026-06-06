import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';
import { MasterListComponent } from '@/shared/master-list.component';
import { OrgService } from '../org.service';
import { UtilityService } from '../../../../../app/layout/service/utility.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { PartyService } from '@/pages/master/party/party.service';
import { environment } from '../../../../../environment/environment';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { UiLabelPipe } from '@/shared/pipe/ui-label.pipe';
import { DatePickerModule } from 'primeng/datepicker';
import { CalendarModule } from 'primeng/calendar';
import { RoleManagementService } from '@/shared/services/role-management.service';
import { TableModule } from 'primeng/table';
import { TextareaModule } from 'primeng/textarea';
import { InputNumberModule } from 'primeng/inputnumber';
import { finalize } from 'rxjs';

type TripExecutionActionType = 'ARRIVE' | 'LOAD' | 'UNLOAD' | 'DEPARTURE';

interface TripExecutionConsignmentRecord {
  cnNumber: string;
}

type TripExecutionConsignment = string | TripExecutionConsignmentRecord;

interface TripRouteSegment {
  id?: string;
  routeSegmentId?: string;
  tripId?: string;
  sequence?: number;
  location?: string;
  segmentCode?: string;
  segmentName?: string;
  fromLocation?: string | { name?: string; nameCode?: string; codeValue?: string };
  toLocation?: string | { name?: string; nameCode?: string; codeValue?: string };
  pickupWeight?: number;
  deliveryWeight?: number;
  balanceWeight?: number;
  distance?: number;
  duration?: number;
  loadCns?: TripExecutionConsignment[];
  unloadCns?: TripExecutionConsignment[];
  loadStartAt?: string | null;
  loadEndAt?: string | null;
  unloadStartAt?: string | null;
  unloadEndAt?: string | null;
  vehicleArrivedAt?: string | null;
  vehicleDepartedAt?: string | null;
  lastEventType?: string | null;
  lastEventAt?: string | null;
  remarks?: string | null;
}

interface TripExecutionActionDialogInput {
  tripId: string;
  routeSegment: TripRouteSegment;
  actionType: TripExecutionActionType;
}

interface TripExecutionSubmitPayload {
  tripId: string;
  routeSegmentId: string;
  eventType: TripExecutionActionType;
  data: TripExecutionEventData | TripExecutionLoadData[] | TripExecutionUnloadData[];
}

interface TripExecutionEventData {
  eventDateTime: string;
  remarks: string;
}

interface TripExecutionLoadData {
  cnNumber: string;
  loadDateTime: string;
  loadQty: number;
  remarks: string;
}

interface TripExecutionUnloadData {
  cnNumber: string;
  unloadDateTime: string;
  unloadQty: number;
  remarks: string;
}

interface TripExecutionActionConfig {
  titleKey: string;
  titleFallback: string;
  sourceKey?: 'loadCns' | 'unloadCns';
  dateControlName: 'eventDateTime' | 'loadDateTime' | 'unloadDateTime';
  dateLabelKey: string;
  dateLabelFallback: string;
  qtyControlName?: 'loadQty' | 'unloadQty';
  qtyLabelKey?: string;
  qtyLabelFallback?: string;
}

interface LoadedCnState {
  loadedQty: number;
  routeSegmentSequence: number;
}

type TripExecutionItemFormGroup = FormGroup<{
  cnNumber: FormControl<string>;
  loadDateTime: FormControl<Date | null>;
  loadQty: FormControl<number | null>;
  unloadDateTime: FormControl<Date | null>;
  unloadQty: FormControl<number | null>;
  remarks: FormControl<string | null>;
}>;

type TripExecutionActionForm = FormGroup<{
  eventDateTime: FormControl<Date | null>;
  remarks: FormControl<string | null>;
  items: FormArray<TripExecutionItemFormGroup>;
}>;

@Component({
  selector: 'app-trip-execution',
  standalone: true,
  providers: [ConfirmationService, UiLabelPipe],
  imports: [
    MasterListComponent,
    ConfirmDialogModule,
    DialogModule,
    InputTextModule,
    DropdownModule,
    ButtonModule,
    ReactiveFormsModule,
    CommonModule,
    UiLabelPipe,
    DatePickerModule,
    CalendarModule,
    TableModule,
    TextareaModule,
    InputNumberModule
  ],
  templateUrl: './trip-execution.component.html',
  styleUrl: './trip-execution.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TripExecutionComponent implements OnInit {

  private roleManagementService = inject(RoleManagementService);
  private cdr = inject(ChangeDetectorRef);

  // ─── Table State ──────────────────────────────────────────────────────────────
  rowData: any[] = [];
  totalItems = 0;
  lastPayload: any = {
    page: 1, limit: 25, search: '', sortBy: '', sortOrder: '',
  };

  // ─── Module / Component ───────────────────────────────────────────────────────
  moduleName = '';
  componentName = '';

  // ─── Grid Config ──────────────────────────────────────────────────────────────
  columnDefs: any[] = [];
  defaultColDef = {
    resizable: true,
    editable: false,
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 150,
    suppressSorting: false,
    suppressFilterSync: true,
  };
  gridOptions = {
    rowSelection: { mode: 'multiRow', checkboxes: true, headerCheckbox: true },
  };

  // ─── Trip Event Dialog ────────────────────────────────────────────────────────
  showTripEventDialog = false;
  tripEventForm: FormGroup;
  selectedTrip: any = null;
  filteredEventOptions: any[] = [];

  // ─── Start / End / Cancel Dialogs ───────────────────────────────────────────
  showStartTripDialog = false;
  showEndTripDialog = false;
  showCancelTripDialog = false;
  showStartTrip = false;
  showEndTrip = false;
  showCancelTrip = false;
  showCancelTripFilter = false;
  isStartingTrip = false;
  isEndingTrip = false;
  isCancellingTrip = false;
  showTripExecution = false;
  showTripExecutionDialog = signal(false);
  showTripExecutionActionDialog = signal(false);
  showTripEvent = false;
  startTripForm: FormGroup;
  endTripForm: FormGroup;
  cancelTripForm: FormGroup;
  tripExecutionActionForm: TripExecutionActionForm;
  selectedRouteSegment = signal<TripRouteSegment | null>(null);
  currentAction = signal<TripExecutionActionType | null>(null);
  loading = signal(false);
  private readonly loadedCnState = new Map<string, LoadedCnState>();

  private uiLabelPipe = inject(UiLabelPipe);
  private readonly tripExecutionActionConfigs: Record<TripExecutionActionType, TripExecutionActionConfig> = {
    ARRIVE: {
      titleKey: 'dialogs.arrive',
      titleFallback: 'Arrive',
      dateControlName: 'eventDateTime',
      dateLabelKey: 'label.eventDateTime',
      dateLabelFallback: 'Event Date Time'
    },
    LOAD: {
      titleKey: 'dialogs.load',
      titleFallback: 'Load',
      sourceKey: 'loadCns',
      dateControlName: 'loadDateTime',
      dateLabelKey: 'label.loadDateTime',
      dateLabelFallback: 'Load Date Time',
      qtyControlName: 'loadQty',
      qtyLabelKey: 'label.loadQty',
      qtyLabelFallback: 'Load Qty'
    },
    UNLOAD: {
      titleKey: 'dialogs.unload',
      titleFallback: 'Unload',
      sourceKey: 'unloadCns',
      dateControlName: 'unloadDateTime',
      dateLabelKey: 'label.unloadDateTime',
      dateLabelFallback: 'Unload Date Time',
      qtyControlName: 'unloadQty',
      qtyLabelKey: 'label.unloadQty',
      qtyLabelFallback: 'Unload Qty'
    },
    DEPARTURE: {
      titleKey: 'dialogs.departure',
      titleFallback: 'Departure',
      dateControlName: 'eventDateTime',
      dateLabelKey: 'label.eventDateTime',
      dateLabelFallback: 'Event Date Time'
    }
  };

  exportFn = (payload: any) => {
    return this.orgService.getTrip(this.buildPayload(payload));
  };

  constructor(
    private route: ActivatedRoute,
    private orgService: OrgService,
    private partyService: PartyService,
    private utilityService: UtilityService,
    private commonFunctionService: CommonFunctionService,
    private fb: FormBuilder,
  ) {
    this.tripEventForm = this.fb.group({
      eventName: ['', Validators.required],
      eventDate: ['', Validators.required],
      remark: ['']
    });

    this.startTripForm = this.fb.group({
      startDate: [null, Validators.required],
      remark: ['']
    });

    this.endTripForm = this.fb.group({
      endDate: [null, Validators.required],
      remark: ['']
    });

    this.cancelTripForm = this.fb.group({
      reason: ['', Validators.required]
    });

    this.tripExecutionActionForm = this.fb.group({
      eventDateTime: this.fb.control<Date | null>(null),
      remarks: this.fb.control<string | null>(''),
      items: this.fb.array<TripExecutionItemFormGroup>([])
    });
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params: any) => {
      if (params['moduleName'] && params['componentName']) {
        this.moduleName = params['moduleName'];
        this.componentName = params['componentName'];
        sessionStorage.setItem('currentModule', this.moduleName);
        sessionStorage.setItem('currentComponent', this.componentName);
      } else {
        this.moduleName = sessionStorage.getItem('currentModule') || '';
        this.componentName = sessionStorage.getItem('currentComponent') || '';
      }
      this.cdr.markForCheck();
    });
    this.setToolbarPermissions();
    this.getData(this.lastPayload);
  }


  setToolbarPermissions(): void {
      const permissions = this.roleManagementService.getPermissionsForComponent(this.moduleName, this.componentName);
      this.showStartTrip = permissions.includes('write');
      this.showEndTrip = permissions.includes('write');
      this.showCancelTrip = permissions.includes('write');
      this.showCancelTripFilter = permissions.includes('write');
      this.showTripExecution = permissions.includes('write') || permissions.includes('update');
      this.showTripEvent = permissions.includes('write') || permissions.includes('update');
  }


  openTripExecutionDialog(event: any): void {
    const selected = Array.isArray(event) ? event[0] : event;
    
    if (!selected?.id) {
      this.utilityService.showWarn('Please select a row first');
      return;
    }
    this.selectedTrip = selected;
    this.hydrateLoadedCnState();
    this.showTripExecutionDialog.set(true);
    this.cdr.markForCheck();
  }

  closeTripExecutionDialog(): void {
    this.showTripExecutionDialog.set(false);
    this.selectedTrip = null;
    this.closeTripExecutionActionDialog();
    this.cdr.markForCheck();
  }

  onTripExecutionDialogVisibleChange(visible: boolean): void {
    if (!visible) {
      this.closeTripExecutionDialog();
      return;
    }

    this.showTripExecutionDialog.set(true);
  }

  get routeSegments(): TripRouteSegment[] {
    return Array.isArray(this.selectedTrip?.routeSegment) ? this.selectedTrip.routeSegment : [];
  }

  get executionItems(): FormArray<TripExecutionItemFormGroup> {
    return this.tripExecutionActionForm.controls.items;
  }

  get currentActionConfig(): TripExecutionActionConfig | null {
    const actionType = this.currentAction();
    return actionType ? this.tripExecutionActionConfigs[actionType] : null;
  }

  get tripExecutionActionDialogHeader(): string {
    const config = this.currentActionConfig;
    return config ? this.uiLabelPipe.transform(config.titleKey, config.titleFallback) : '';
  }

  get tripExecutionDialogHeader(): string {
    const title = this.uiLabelPipe.transform('dialogs.tripExecution', 'Trip Execution');
    return this.selectedTrip?.tripNumber ? `${title} - ${this.selectedTrip.tripNumber}` : title;
  }

  openTripExecutionActionDialog(routeSegment: TripRouteSegment, actionType: TripExecutionActionType): void {
    const tripId = this.selectedTrip?.id;

    if (!tripId) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.selectRowToUpdate', 'Please select a row to update.')
      );
      return;
    }

    this.selectedRouteSegment.set(routeSegment);
    this.currentAction.set(actionType);
    this.buildTripExecutionActionForm(routeSegment, actionType);
    this.showTripExecutionActionDialog.set(true);
    this.cdr.markForCheck();
  }

  closeTripExecutionActionDialog(): void {
    this.showTripExecutionActionDialog.set(false);
    this.selectedRouteSegment.set(null);
    this.currentAction.set(null);
    this.loading.set(false);
    this.resetTripExecutionActionForm();
    this.cdr.markForCheck();
  }

  onTripExecutionActionDialogVisibleChange(visible: boolean): void {
    if (!visible) {
      this.closeTripExecutionActionDialog();
      return;
    }

    this.showTripExecutionActionDialog.set(true);
  }

  isSegmentActionEnabled(routeSegment: TripRouteSegment, actionType: TripExecutionActionType): boolean {
    if (actionType === 'LOAD') return (routeSegment.loadCns?.length || 0) > 0;
    if (actionType === 'UNLOAD') return (routeSegment.unloadCns?.length || 0) > 0;
    return true;
  }

  getRouteSegmentId(routeSegment: TripRouteSegment): string {
    return routeSegment.id || routeSegment.routeSegmentId || '';
  }

  getRouteSegmentName(routeSegment: TripRouteSegment): string {
    if (routeSegment.sequence && routeSegment.location) return `${routeSegment.sequence}. ${routeSegment.location}`;
    return routeSegment.location || routeSegment.segmentName || routeSegment.segmentCode || this.getRouteSegmentId(routeSegment) || '-';
  }

  getLocationLabel(value: TripRouteSegment['fromLocation']): string {
    if (!value) return '-';
    if (typeof value === 'string') return value;
    return value.name || value.nameCode || value.codeValue || '-';
  }

  getDistanceKm(distance?: number): string {
    return typeof distance === 'number' ? (distance / 1000).toFixed(2) : '0.00';
  }

  getEta(duration?: number): string {
    if (!duration) return '0m';

    const totalMinutes = Math.round(duration / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (!hours) return `${minutes}m`;
    return `${hours}h ${minutes}m`;
  }

  getConsignmentList(consignments?: TripExecutionConsignment[]): string {
    if (!consignments?.length) return '-';
    return consignments.map((consignment) => this.getConsignmentNumber(consignment)).join(', ');
  }

  submitTripExecutionAction(): void {
    const actionInput = this.getTripExecutionActionDialogInput();

    if (!actionInput) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.requiredValidation', 'Please fill all required fields.')
      );
      return;
    }

    if (this.tripExecutionActionForm.invalid) {
      this.tripExecutionActionForm.markAllAsTouched();
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.requiredValidation', 'Please fill all required fields.')
      );
      return;
    }

    if (!this.validateTripExecutionAction(actionInput)) {
      this.tripExecutionActionForm.markAllAsTouched();
      return;
    }

    const payload: TripExecutionSubmitPayload = {
      tripId: actionInput.tripId,
      routeSegmentId: this.getRouteSegmentId(actionInput.routeSegment),
      eventType: actionInput.actionType,
      data: this.buildTripExecutionPayloadData(actionInput.actionType)
    };

    this.loading.set(true);
    this.submitTripExecutionPayload(payload, actionInput).pipe(
      finalize(() => {
        this.loading.set(false);
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (res) => {
        this.captureTripExecutionActionState(payload);
        this.utilityService.showSuccess(
          this.uiLabelPipe.transform('successMessages.tripExecutionSaved', res.message)
        );
        this.closeTripExecutionActionDialog();
        this.getData(this.lastPayload);
      },
      error: (err: { error?: { message?: string } }) => {
        this.utilityService.showError(
          err?.error?.message || this.uiLabelPipe.transform('errorMessages.tripExecutionSaveFailed', 'Trip execution action failed')
        );
      }
    });
  }

  private submitTripExecutionPayload(payload: TripExecutionSubmitPayload, actionInput: TripExecutionActionDialogInput) {
    if (this.isTripExecutionEditAction(actionInput)) {
      return this.orgService.updateTripExecution(payload.routeSegmentId, payload);
    }

    return this.orgService.saveTripExecution(payload);
  }

  private isTripExecutionEditAction(actionInput: TripExecutionActionDialogInput): boolean {
    const routeSegment = actionInput.routeSegment;

    if (actionInput.actionType === 'ARRIVE') return !!routeSegment.vehicleArrivedAt;
    if (actionInput.actionType === 'DEPARTURE') return !!routeSegment.vehicleDepartedAt;
    if (actionInput.actionType === 'LOAD') return !!routeSegment.loadStartAt || !!routeSegment.loadEndAt;
    return !!routeSegment.unloadStartAt || !!routeSegment.unloadEndAt;
  }

  private buildTripExecutionActionForm(routeSegment: TripRouteSegment, actionType: TripExecutionActionType): void {
    this.resetTripExecutionActionForm();
    const config = this.tripExecutionActionConfigs[actionType];
    this.tripExecutionActionForm.controls.remarks.setValue(routeSegment.remarks || '');

    if (!config.sourceKey) {
      this.tripExecutionActionForm.controls.eventDateTime.setValidators(Validators.required);
      this.tripExecutionActionForm.controls.eventDateTime.setValue(this.getSegmentActionDate(routeSegment, actionType));
      this.tripExecutionActionForm.controls.eventDateTime.updateValueAndValidity();
      return;
    }

    const consignments = routeSegment[config.sourceKey] || [];
    consignments.forEach((consignment) => {
      this.executionItems.push(this.createTripExecutionItemForm(consignment, routeSegment, actionType));
    });
  }

  private createTripExecutionItemForm(
    consignment: TripExecutionConsignment,
    routeSegment: TripRouteSegment,
    actionType: TripExecutionActionType
  ): TripExecutionItemFormGroup {
    const itemForm = this.fb.group({
      cnNumber: this.fb.nonNullable.control(this.getConsignmentNumber(consignment)),
      loadDateTime: this.fb.control<Date | null>(this.toOptionalDate(routeSegment.loadStartAt)),
      loadQty: this.fb.control<number | null>(null),
      unloadDateTime: this.fb.control<Date | null>(this.toOptionalDate(routeSegment.unloadStartAt)),
      unloadQty: this.fb.control<number | null>(null),
      remarks: this.fb.control<string | null>(routeSegment.remarks || '')
    });

    if (actionType === 'LOAD') {
      itemForm.controls.loadDateTime.setValidators(Validators.required);
      itemForm.controls.loadQty.setValidators(Validators.required);
      itemForm.controls.loadDateTime.updateValueAndValidity();
      itemForm.controls.loadQty.updateValueAndValidity();
    }

    if (actionType === 'UNLOAD') {
      itemForm.controls.unloadDateTime.setValidators(Validators.required);
      itemForm.controls.unloadQty.setValidators([
        Validators.required,
        ...this.getUnloadQuantityValidators(itemForm.controls.cnNumber.value)
      ]);
      itemForm.controls.unloadDateTime.updateValueAndValidity();
      itemForm.controls.unloadQty.updateValueAndValidity();
    }

    return itemForm;
  }

  private getConsignmentNumber(consignment: TripExecutionConsignment): string {
    return typeof consignment === 'string' ? consignment : consignment.cnNumber;
  }

  private getSegmentActionDate(routeSegment: TripRouteSegment, actionType: TripExecutionActionType): Date | null {
    if (actionType === 'ARRIVE') return this.toOptionalDate(routeSegment.vehicleArrivedAt);
    if (actionType === 'DEPARTURE') return this.toOptionalDate(routeSegment.vehicleDepartedAt);
    if (actionType === 'LOAD') return this.toOptionalDate(routeSegment.loadStartAt);
    return this.toOptionalDate(routeSegment.unloadStartAt);
  }

  private getUnloadQuantityValidators(cnNumber: string) {
    const loadedState = this.loadedCnState.get(cnNumber);
    return loadedState ? [Validators.max(loadedState.loadedQty)] : [];
  }

  private hydrateLoadedCnState(): void {
    this.loadedCnState.clear();

    this.routeSegments.forEach((segment) => {
      if (!segment.loadEndAt && !segment.loadStartAt) return;

      const loadQuantity = this.resolveSegmentLoadQuantity(segment);
      (segment.loadCns || []).forEach((cn) => {
        this.loadedCnState.set(this.getConsignmentNumber(cn), {
          loadedQty: loadQuantity,
          routeSegmentSequence: segment.sequence || 0
        });
      });
    });
  }

  private resolveSegmentLoadQuantity(segment: TripRouteSegment): number {
    const cnCount = segment.loadCns?.length || 1;
    return Number(segment.pickupWeight || 0) / cnCount;
  }

  private validateTripExecutionAction(actionInput: TripExecutionActionDialogInput): boolean {
    if (actionInput.actionType !== 'UNLOAD') return true;

    const invalidCn = this.executionItems.controls.find((itemForm) => {
      const cnNumber = itemForm.controls.cnNumber.value;
      return !this.isConsignmentLoadedBeforeSegment(cnNumber, actionInput.routeSegment);
    });

    if (invalidCn) {
      invalidCn.controls.unloadQty.setErrors({
        ...(invalidCn.controls.unloadQty.errors || {}),
        notLoaded: true
      });
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.cnNotLoadedBeforeUnload', 'CN cannot be unloaded before it is loaded.')
      );
      return false;
    }

    const overQtyCn = this.executionItems.controls.find((itemForm) => {
      const cnNumber = itemForm.controls.cnNumber.value;
      const loadedState = this.loadedCnState.get(cnNumber);
      const unloadQty = Number(itemForm.controls.unloadQty.value || 0);
      return !!loadedState && unloadQty > loadedState.loadedQty;
    });

    if (overQtyCn) {
      overQtyCn.controls.unloadQty.setErrors({
        ...(overQtyCn.controls.unloadQty.errors || {}),
        max: true
      });
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.unloadQtyExceedsLoadQty', 'Unload quantity cannot be more than load quantity.')
      );
      return false;
    }

    return true;
  }

  private isConsignmentLoadedBeforeSegment(cnNumber: string, routeSegment: TripRouteSegment): boolean {
    const currentSequence = routeSegment.sequence || 0;
    const loadedState = this.loadedCnState.get(cnNumber);

    if (loadedState && loadedState.routeSegmentSequence <= currentSequence) return true;

    return this.routeSegments.some((segment) => {
      const segmentSequence = segment.sequence || 0;
      return segmentSequence < currentSequence && (segment.loadCns || []).some((cn) => this.getConsignmentNumber(cn) === cnNumber);
    });
  }

  private captureTripExecutionActionState(payload: TripExecutionSubmitPayload): void {
    if (payload.eventType !== 'LOAD' || !Array.isArray(payload.data)) return;

    const routeSegment = this.selectedRouteSegment();
    const routeSegmentSequence = routeSegment?.sequence || 0;

    (payload.data as TripExecutionLoadData[]).forEach((item) => {
      this.loadedCnState.set(item.cnNumber, {
        loadedQty: item.loadQty,
        routeSegmentSequence
      });
    });
  }

  private resetTripExecutionActionForm(): void {
    this.tripExecutionActionForm.controls.eventDateTime.clearValidators();
    this.tripExecutionActionForm.controls.eventDateTime.reset(null);
    this.tripExecutionActionForm.controls.eventDateTime.updateValueAndValidity();
    this.tripExecutionActionForm.controls.remarks.reset('');
    this.executionItems.clear();
  }

  private getTripExecutionActionDialogInput(): TripExecutionActionDialogInput | null {
    const tripId = this.selectedTrip?.id;
    const routeSegment = this.selectedRouteSegment();
    const actionType = this.currentAction();

    if (!tripId || !routeSegment || !actionType) return null;
    return { tripId, routeSegment, actionType };
  }

  private buildTripExecutionPayloadData(
    actionType: TripExecutionActionType
  ): TripExecutionEventData | TripExecutionLoadData[] | TripExecutionUnloadData[] {
    const formValue = this.tripExecutionActionForm.getRawValue();

    if (actionType === 'ARRIVE' || actionType === 'DEPARTURE') {
      return {
        eventDateTime: this.toIsoDateTime(formValue.eventDateTime),
        remarks: formValue.remarks?.trim() || ''
      };
    }

    if (actionType === 'LOAD') {
      return formValue.items.map((item) => ({
        cnNumber: item.cnNumber,
        loadDateTime: this.toIsoDateTime(item.loadDateTime),
        loadQty: Number(item.loadQty),
        remarks: item.remarks?.trim() || ''
      }));
    }

    return formValue.items.map((item) => ({
      cnNumber: item.cnNumber,
      unloadDateTime: this.toIsoDateTime(item.unloadDateTime),
      unloadQty: Number(item.unloadQty),
      remarks: item.remarks?.trim() || ''
    }));
  }

  private toIsoDateTime(value: Date | string | null): string {
    return value ? new Date(value).toISOString() : '';
  }

  viewCancelledTrips(event: any): void {
    const payload = { filters: { isCancelled: true } };
    this.getData(payload);
  }

  onTablePayload(payload: any): void {
    this.lastPayload = { ...this.lastPayload, ...payload };
    this.getData(this.lastPayload);
  }

  getData(payload: any): void {
    const payloadObj = this.buildPayload();
    payloadObj.filters = { ...payloadObj.filters, ...(payload?.filters || {}) };

    this.orgService.getTrip(payloadObj).subscribe({
      next: (response) => {
        this.rowData = response?.data?.data || [];
        this.totalItems = response?.data?.totalRecords || 0;
        this.cdr.markForCheck();
      },
      error: (err) => {
        console.error('Error fetching trip execution data:', err);
        this.utilityService.showError('Error fetching trip data.');
        this.cdr.markForCheck();
      },
    });
  }

  private resolveSelectedRow(row: any): any {
    return Array.isArray(row) ? row[0] : row;
  }

  private toOptionalDate(value: any): Date | null {
    if (!value) return null;
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  openStartTripDialog(row: any): void {
    const selected = this.resolveSelectedRow(row);
    if (!selected?.id) {
      this.utilityService.showWarn('Please select a row first');
      return;
    }

    this.selectedTrip = selected;
    this.startTripForm.reset({
      startDate: this.toOptionalDate(selected?.startDate),
      remark: ''
    });
    this.showStartTripDialog = true;
  }

  closeStartTripDialog(): void {
    this.showStartTripDialog = false;
    this.isStartingTrip = false;
    this.startTripForm.reset({ startDate: null, remark: '' });
  }

  confirmStartTrip(): void {
    if (this.startTripForm.invalid) {
      this.startTripForm.markAllAsTouched();
      this.utilityService.showWarn('Please select start date');
      return;
    }

    const payloadValue = this.startTripForm.value;
    const payload: { startDate: string; remark?: string } = {
      startDate: new Date(payloadValue.startDate).toISOString()
    };
    const remark = payloadValue.remark?.trim();
    if (remark) payload.remark = remark;

    this.isStartingTrip = true;
    this.orgService.startTrip(this.selectedTrip.id, payload).subscribe({
      next: (res: any) => {
        this.isStartingTrip = false;
        this.utilityService.showSuccess(res?.message || 'Trip started successfully');
        this.closeStartTripDialog();
        this.getData(this.lastPayload);
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        this.isStartingTrip = false;
        this.utilityService.showError(err?.error?.message || 'Start trip failed');
        this.cdr.markForCheck();
      }
    });
  }

  openEndTripDialog(row: any): void {
    const selected = this.resolveSelectedRow(row);
    if (!selected?.id) {
      this.utilityService.showWarn('Please select a row first');
      return;
    }

    this.selectedTrip = selected;
    this.endTripForm.reset({
      endDate: this.toOptionalDate(selected?.endDate),
      remark: ''
    });
    this.showEndTripDialog = true;
  }

  closeEndTripDialog(): void {
    this.showEndTripDialog = false;
    this.isEndingTrip = false;
    this.endTripForm.reset({ endDate: null, remark: '' });
  }

  confirmEndTrip(): void {
    if (this.endTripForm.invalid) {
      this.endTripForm.markAllAsTouched();
      this.utilityService.showWarn('Please select end date');
      return;
    }

    const payloadValue = this.endTripForm.value;
    const payload: { endDate: string; remark?: string } = {
      endDate: new Date(payloadValue.endDate).toISOString()
    };
    const remark = payloadValue.remark?.trim();
    if (remark) payload.remark = remark;

    this.isEndingTrip = true;
    this.orgService.endTrip(this.selectedTrip.id, payload).subscribe({
      next: (res: any) => {
        this.isEndingTrip = false;
        this.utilityService.showSuccess(res?.message || 'Trip ended successfully');
        this.closeEndTripDialog();
        this.getData(this.lastPayload);
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        this.isEndingTrip = false;
        this.utilityService.showError(err?.error?.message || 'End trip failed');
        this.cdr.markForCheck();
      }
    });
  }

  openCancelTripDialog(row: any): void {
    const selected = this.resolveSelectedRow(row);
    if (!selected?.id) {
      this.utilityService.showWarn('Please select a row first');
      return;
    }

    this.selectedTrip = selected;
    this.cancelTripForm.reset({ reason: '' });
    this.showCancelTripDialog = true;
    this.cdr.markForCheck();
  }

  closeCancelTripDialog(): void {
    this.showCancelTripDialog = false;
    this.isCancellingTrip = false;
    this.cancelTripForm.reset({ reason: '' });
    this.cdr.markForCheck();
  }

  onCancelTripDialogVisibleChange(visible: boolean): void {
    if (!visible) {
      this.closeCancelTripDialog();
      return;
    }

    this.showCancelTripDialog = true;
  }

  confirmCancelTrip(): void {
    if (this.cancelTripForm.invalid) {
      this.cancelTripForm.markAllAsTouched();
      this.utilityService.showWarn('Please enter a reason');
      return;
    }

    const reason = this.cancelTripForm.get('reason')?.value?.trim();
    this.isCancellingTrip = true;
    this.orgService.cancelTrip(this.selectedTrip.id, { reason }).subscribe({
      next: (res: any) => {
        this.isCancellingTrip = false;
        this.utilityService.showSuccess(res?.message || 'Trip cancelled successfully');
        this.closeCancelTripDialog();
        this.getData(this.lastPayload);
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        this.isCancellingTrip = false;
        this.utilityService.showError(err?.error?.message || 'Cancel failed');
        this.cdr.markForCheck();
      }
    });
  }

  openTripEventDialog(row: any): void {
    if (!row) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.selectRowToUpdate', 'Please select a row to update.')
      );
      return;
    }
    const selected = Array.isArray(row) ? row[0] : row;
    this.selectedTrip = selected;
    const tripEvents = selected.tripEvents || [];

    if (tripEvents.length === 0) {
      this.loadEvents(null);
    } else {
      const latestEvent = tripEvents.reduce((prev: any, curr: any) => {
        return new Date(curr.eventDate) > new Date(prev.eventDate) ? curr : prev;
      });
      this.loadEvents(latestEvent.eventId);
    }

    this.showTripEventDialog = true;
  }

  loadEvents(latestEventId: string | null): void {
    const payload: any = {
      include: {
        prerequisite: {
          include: {
            event: {
              select: { nameCode: true }
            }
          }
        },
        eventName: {
          select: { codeValue: true }
        }
      }
    };

    if (latestEventId) {
      payload.filters = {
        prerequisite: {
          some: {
            prerequisiteId: latestEventId
          }
        }
      };
    } else {
      payload.filters = {
        prerequisite: {
          none: {}
        }
      };
    }

    this.partyService.getEvent(payload).subscribe({
      next: (response) => {
        const events = response?.data?.data || [];
        this.filteredEventOptions = events.map((event: any) => ({
          label: event.eventName?.codeValue || event.nameCode,
          value: event.id
        }));
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.utilityService.showError('Error loading events.');
        this.filteredEventOptions = [];
        this.cdr.markForCheck();
      }
    });
  }

  submitTripEvent(): void {
    if (this.tripEventForm.invalid) {
      this.utilityService.showWarn(
        this.uiLabelPipe.transform('errorMessages.requiredValidation', 'Please fill all required fields.')
      );
      return;
    }

    const payload = {
      tripId: this.selectedTrip.id,
      eventId: this.tripEventForm.get('eventName')?.value,
      eventDate: this.tripEventForm.get('eventDate')?.value,
      remark: this.tripEventForm.get('remark')?.value || '',
    };

    this.orgService.addTripEvent(payload).subscribe({
      next: (res: any) => {
        this.utilityService.showSuccess(res?.message || 'Trip Event added successfully');
        this.closeTripEventDialog();
        this.getData(this.lastPayload);
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        const errorMessage = err?.error?.message || 'Error adding trip event';
        this.utilityService.showError(errorMessage);
        this.cdr.markForCheck();
      }
    });
  }

  closeTripEventDialog(): void {
    this.showTripEventDialog = false;
    this.tripEventForm.reset();
    this.selectedTrip = null;
    this.filteredEventOptions = [];
  }

  buildPayload(extra = {}): any {
    return {
      page: this.lastPayload.page,
      limit: this.lastPayload.limit,
      ...(this.lastPayload.search ? { search: { name: this.lastPayload.search } } : {}),
      sortBy: this.lastPayload.sortBy || 'createdAt',
      sortOrder: this.lastPayload.sortOrder || 'desc',
      ...extra,
      filters:{
        status:{codeValue:{in: ['Started', 'Ended', 'Released','Cancelled']}},
        isCancelled: false
      },
      "include": {
        "tripEvents": true,
        routeSegment:{include:{operationEvents: true}},
        "status": {
          "select": {
            "codeValue": true
          }
        },
        "vehicleType": {
          "select": {
            "vehicleType": true,
            "capacity": true
          }
        },
        "vendor": {
          "select": {
            "id": true,
            "name": true,
            "code": true
          }
        },
        "vehicle": {
          "select": {
            "vehicleNumber": true
          }
        },
        "driver": {
          "select": {
            "nameCode": true
          }
        },
        "tripHandlers": {
          "include": {
            "bid": {
              "include": {
                "bidSuppliers": {
                  "include": {
                    vendor: true,
                    "bidSupplierResponses": true
                  }
                }
              }
            },
            "details": {
              "include": {
                "role": {
                  "select": {
                    "id": true,
                    "roleName": true
                  }
                },
                handlerInfo: {
                  select: {
                    employeeName: true,
                    empCode: true,
                    employeeContact: true,
                    vendorEmployeeId: true,
                    employeeId: true
                  }
                }
              }
            }
          }
        },
        "tripEquipments": {
          "include": {
            "bid": {
              "include": {
                "bidSuppliers": {
                  "include": {
                    vendor: true,
                    "bidSupplierResponses": true
                  }
                }
              }
            },
            "details": {
              "include": {
                "equipment": {
                  "select": {
                    "id": true,
                    "itemId": true,
                    "nameCode": true
                  }
                },
                "equipmentInfo": {
                  "select": {
                    "operatorName": true,
                    "operatorContact": true,
                    "equipmentSrNo": true,
                  }
                }
              }
            }
          }
        },
        "bid": {
          "where": {
            "tripHandler": null,
            "tripEquipment": null
          },
          "include": {
            "bidSuppliers": {
              "include": {
                vendor: true,
                "bidSupplierResponses": true
              }
            }
          }
        },
        "tripSheet": {
          "include": {
            "vehicle": {
              "select": {
                "id": true,
                "vehicleNumber": true,
              }
            },
            "driver": {
              "select": {
                "id": true,
                "nameCode": true
              }
            }
          }
        }
      }
    };
  }
}
