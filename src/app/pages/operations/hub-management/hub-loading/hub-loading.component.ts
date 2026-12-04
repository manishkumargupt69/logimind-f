import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DatePickerModule } from 'primeng/datepicker';
import { DialogModule } from 'primeng/dialog';
import { TooltipModule } from 'primeng/tooltip';

import { BAY_MASTER_ENDPOINT, LOCATION_ENDPOINTS } from '@/apiEndPoint';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { AdminService } from '@/pages/masterData/admin/admin.service';
import { TripService } from '@/pages/masterData/fleet/trip/trip.service';
import { OperationsService } from '@/pages/operations/operations.service';
import { TransportJobPlanningComponent } from '@/pages/operations/transport-job-planning/transport-job-planning.component';
import {
  SortableFilterColumn,
  SortableFilterTableComponent
} from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { ListStateService } from '@/shared/services/list-state.service';

import { HubManagementService } from '../hub.service';
import {
  buildEligibleCnSearchPayload,
  buildEligibleConsignmentColumns,
  buildTripPlanningContext,
  calculateSelectionSummary,
  extractEligibleConsignments,
  extractTripJobsFromResponse,
  formatQuantity,
  getInitialBranchData,
  mapBayOptions,
  mapBranchOption
} from './hub-loading.helpers';
import {
  HUB_LOADING_UOM,
  HubBayOption,
  HubBranchOption,
  HubEligibleConsignment,
  HubTripPlanningFilters
} from './hub-loading.models';

@Component({
  selector: 'app-hub-loading',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    DialogModule,
    DatePickerModule,
    ButtonModule,
    CheckboxModule,
    TooltipModule,
    LazyDropdownComponent,
    SortableFilterTableComponent,
    TransportJobPlanningComponent
  ],
  templateUrl: './hub-loading.component.html',
  styleUrls: ['./hub-loading.component.scss']
})
export class HubLoadingComponent implements OnInit, OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly hubService = inject(HubManagementService);
  private readonly adminService = inject(AdminService);
  private readonly utilityService = inject(UtilityService);
  private readonly translationService = inject(TranslationService);
  private readonly operationsService = inject(OperationsService);
  private readonly router = inject(Router);
  private readonly listStateService = inject(ListStateService);
  private readonly tripService = inject(TripService);

  private readonly destroy$ = new Subject<void>();

  @ViewChild(SortableFilterTableComponent) private eligibleTable?: SortableFilterTableComponent;

  readonly LOCATION_ENDPOINTS = LOCATION_ENDPOINTS;
  readonly BAY_MASTER_ENDPOINT = BAY_MASTER_ENDPOINT;

  readonly weightUomLabel = () => this.t('label.ton', HUB_LOADING_UOM.WEIGHT);
  readonly volumeUomLabel = () => this.t('label.cft', HUB_LOADING_UOM.VOLUME);

  readonly branchPayload = {
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: {
      id: true,
      nameCode: true,
      branchName: true,
      branchCode: true
    }
  };

  hubLoadingForm!: FormGroup;
  eligibleColumns: SortableFilterColumn[] = [];

  private branchOptions: HubBranchOption[] = [];
  selectedLocationBranchData = signal<HubBranchOption | null>(getInitialBranchData());
  selectedDestBranchData = signal<HubBranchOption | null>(null);
  selectedBayData = signal<HubBayOption | null>(null);

  hasSearched = signal<boolean>(false);
  isSearching = signal<boolean>(false);
  isFetchingTripJobs = signal<boolean>(false);

  eligibleConsignments = signal<HubEligibleConsignment[]>([]);
  selectedCnIds = signal<Set<string>>(new Set());

  showTripPlanningPopup = signal<boolean>(false);
  tripPlanningJobs = signal<Record<string, unknown>[]>([]);
  tripPlanningFilters = signal<HubTripPlanningFilters | null>(null);

  readonly selectedConsignments = computed<HubEligibleConsignment[]>(() => {
    const ids = this.selectedCnIds();
    return this.eligibleConsignments().filter(row => ids.has(row.id));
  });

  readonly selectionSummary = computed(() =>
    calculateSelectionSummary(this.selectedConsignments())
  );

  readonly isAllEligibleSelected = computed<boolean>(() => {
    const rows = this.eligibleConsignments();
    const ids = this.selectedCnIds();
    return rows.length > 0 && rows.every(row => ids.has(row.id));
  });

  readonly branchResponseTransform = (res: any): HubBranchOption[] => {
    const list = res?.data?.data || res?.data || [];
    return Array.isArray(list) ? list.map(mapBranchOption) : [];
  };

  readonly bayResponseTransform = (res: any): HubBayOption[] => mapBayOptions(res);

  readonly getEligibleRowClass = (row: HubEligibleConsignment): string | null =>
    this.isRowSelected(row) ? 'selected-row' : null;

  get bayPayload(): Record<string, unknown> {
    const branchId = this.hubLoadingForm?.get('branchId')?.value;
    return {
      page: 1,
      limit: 25,
      select: {
        id: true,
        bayNumber: true,
        branch: {
          select: {
            id: true,
            branchCode: true,
            branchName: true,
            bayNumber: true
          }
        }
      },
      search: '',
      sortBy: '',
      sortOrder: '',
      filters: {
        ...(branchId ? { branchId } : {})
      }
    };
  }

  t(
    key: string,
    defaultText: string,
    params?: Record<string, string | number | boolean | null | undefined>
  ): string {
    return this.translationService.translate(key, defaultText, params);
  }

  formatQty(value: unknown): number {
    return formatQuantity(value);
  }

  ngOnInit(): void {
    this.eligibleColumns = buildEligibleConsignmentColumns(this.t.bind(this));
    this.initForm();
    this.loadInitialBranchIfPresent();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onLocationBranchSelect(option: HubBranchOption | null): void {
    this.selectedLocationBranchData.set(option || null);
    this.cacheBranchOption(option);
  }

  onDestBranchSelect(option: HubBranchOption | null): void {
    this.selectedDestBranchData.set(option || null);
    this.cacheBranchOption(option);
  }

  onBaySelect(option: HubBayOption | null): void {
    this.selectedBayData.set(option || null);
  }

  isRowSelected(row: HubEligibleConsignment | null | undefined): boolean {
    return Boolean(row?.id && this.selectedCnIds().has(row.id));
  }

  onToggleAllEligible(checked: boolean): void {
    const visibleRows: HubEligibleConsignment[] =
      this.eligibleTable?.processedData?.map(item => item.row as HubEligibleConsignment) ??
      this.eligibleConsignments();

    const nextIds = new Set(this.selectedCnIds());
    if (checked) {
      visibleRows.forEach(row => {
        if (row?.id) nextIds.add(row.id);
      });
    } else {
      visibleRows.forEach(row => {
        if (row?.id) nextIds.delete(row.id);
      });
    }

    this.selectedCnIds.set(nextIds);
    // Emit shallow array copy so OnPush table refreshes checkbox & rowClass state
    this.eligibleConsignments.update(rows => [...rows]);
  }

  onEligibleRowClick(row: HubEligibleConsignment): void {
    this.setRowSelected(row, !this.isRowSelected(row));
  }

  onRowSelect(checked: boolean, row: HubEligibleConsignment): void {
    this.setRowSelected(row, Boolean(checked));
  }

  searchInventory(silent = false): void {
    const branchId = (this.hubLoadingForm.get('branchId')?.value as string) || '';
    if (!branchId) {
      if (!silent) {
        this.utilityService.showWarn(
          this.t('errorMessages.selectLocationFirst', 'Please select a Location (Branch) first.')
        );
      }
      return;
    }

    const bayId = (this.hubLoadingForm.get('bayId')?.value as string) || '';
    const payload = buildEligibleCnSearchPayload(branchId, bayId);

    this.isSearching.set(true);
    this.hubService
      .geteligibleCnList(payload)
      .pipe(
        finalize(() => this.isSearching.set(false)),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (response: unknown) => {
          this.eligibleConsignments.set(extractEligibleConsignments(response));
          this.selectedCnIds.set(new Set());
          this.hasSearched.set(true);
        },
        error: (err: any) => {
          console.error('Hub loading inventory fetch error:', err);
          this.utilityService.showError(
            err?.error?.message ||
              this.t('errorMessages.failedToFetchInventory', 'Failed to fetch inventory for selected location.')
          );
          this.eligibleConsignments.set([]);
          this.selectedCnIds.set(new Set());
          this.hasSearched.set(true);
        }
      });
  }

  onLoadTrip(): void {
    if (this.isFetchingTripJobs()) {
      return;
    }

    if (this.hubLoadingForm.invalid) {
      this.hubLoadingForm.markAllAsTouched();
    }

    const branchId = (this.hubLoadingForm.get('branchId')?.value as string) || '';
    if (!branchId) {
      this.utilityService.showWarn(
        this.t('errorMessages.locationBranchRequired', 'Location (Branch) is required.')
      );
      return;
    }

    const bayId = (this.hubLoadingForm.get('bayId')?.value as string) || '';
    if (!bayId) {
      this.utilityService.showWarn(this.t('errorMessages.bayRequired', 'Bay is required.'));
      this.hubLoadingForm.get('bayId')?.markAsTouched();
      return;
    }

    const destinationBranchId =
      (this.hubLoadingForm.get('destinationBranchId')?.value as string) || '';
    if (!destinationBranchId) {
      this.utilityService.showWarn(
        this.t('errorMessages.destinationBranchRequired', 'Destination (Branch) is required.')
      );
      this.hubLoadingForm.get('destinationBranchId')?.markAsTouched();
      return;
    }

    const selected = this.selectedConsignments();
    if (selected.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectAtLeastOneCn', 'Please select at least one Consignment Note.')
      );
      return;
    }

    const sourceBranch =
      this.branchOptions.find(b => b.id === branchId) || this.selectedLocationBranchData();
    const destBranch =
      this.branchOptions.find(b => b.id === destinationBranchId) || this.selectedDestBranchData();

    const context = buildTripPlanningContext({
      selectedConsignments: selected,
      bayId,
      sourceBranch,
      destBranch,
      t: this.t.bind(this)
    });

    if (context.cnIds.length === 0) {
      this.utilityService.showWarn(
        this.t('errorMessages.selectAtLeastOneCn', 'Please select at least one Consignment Note.')
      );
      return;
    }

    this.isFetchingTripJobs.set(true);
    this.operationsService
      .fetchTripJobs({ cnIds: context.cnIds })
      .pipe(
        finalize(() => this.isFetchingTripJobs.set(false)),
        takeUntil(this.destroy$)
      )
      .subscribe({
        next: (response: any) => {
          const jobsList = extractTripJobsFromResponse(response);
          if (jobsList.length > 0) {
            this.openTripPlanningDialog(context.normalizeJobs(jobsList), context.filters);
          } else {
            this.utilityService.showWarn(
              this.t(
                'info.noDueJobsFoundInSelectedCns',
                'No due jobs found in selected CNs.'
              )
            );
          }
        },
        error: (err: any) => {
          this.utilityService.showError(
            err?.error?.message ||
              err?.message ||
              this.t(
                'errorMessages.failedToFetchTripJobs',
                'Failed to fetch jobs for the selected Consignment Note(s).'
              )
          );
        }
      });
  }

  closeTripPlanningDialog(): void {
    this.showTripPlanningPopup.set(false);
    this.tripPlanningJobs.set([]);
    this.tripPlanningFilters.set(null);
  }

  onTripPlanningSaved(result: any): void {
    this.closeTripPlanningDialog();
    this.utilityService.showSuccess(
      this.t('info.tripPlannedSuccess', 'Trip planned successfully.')
    );
    this.resetToInitialState();

    if (result?.openResourceAllocation) {
      const tripNumber = (result?.tripNumber || '').toString().trim();
      const tripId = (result?.tripId || '').toString().trim();
      if (tripNumber || tripId) {
        this.listStateService.save('TRIP', {
          filterModel: null,
          sortModel: null,
          page: 1,
          searchString: tripNumber || '',
          selectedRow: { id: tripId, tripNumber, tripNo: tripNumber }
        });
      }
      this.tripService.setAutoAllocateTrip({ tripNumber, tripId });
      this.router.navigate(['/masterData/fleet/trip'], {
        queryParams: {
          ...(tripNumber ? { tripNumber, search: tripNumber } : {}),
          ...(tripId ? { tripId } : {})
        },
        state: {
          info: {
            tripId,
            tripNumber,
            returnUrl: this.router.url
          }
        }
      });
    }
  }

  private setRowSelected(row: HubEligibleConsignment, selected: boolean): void {
    if (!row?.id) return;
    const nextIds = new Set(this.selectedCnIds());
    if (selected) {
      nextIds.add(row.id);
    } else {
      nextIds.delete(row.id);
    }
    this.selectedCnIds.set(nextIds);
    this.eligibleConsignments.update(rows => [...rows]);
  }

  private openTripPlanningDialog(
    jobs: Record<string, unknown>[],
    filters: HubTripPlanningFilters
  ): void {
    this.tripPlanningJobs.set(jobs);
    this.tripPlanningFilters.set(filters);
    this.showTripPlanningPopup.set(true);
  }

  private initForm(): void {
    const initialBranch = getInitialBranchData();
    const storedBranchId = initialBranch?.id || localStorage.getItem('selectBranchId') || '';

    this.selectedLocationBranchData.set(initialBranch);
    if (initialBranch) {
      this.branchOptions = [initialBranch];
    }

    this.hubLoadingForm = this.fb.group({
      branchId: [storedBranchId, Validators.required],
      bayId: ['', Validators.required],
      destinationBranchId: ['', Validators.required],
      dateTime: [new Date()]
    });

    this.hubLoadingForm
      .get('branchId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((branchId: string) => {
        this.onBranchChanged(branchId || '');
      });

    this.hubLoadingForm
      .get('destinationBranchId')
      ?.valueChanges.pipe(takeUntil(this.destroy$))
      .subscribe((destId: string) => {
        const branchId = this.hubLoadingForm.get('branchId')?.value;
        if (destId && branchId && destId === branchId) {
          this.utilityService.showWarn(
            this.t(
              'errorMessages.destinationCannotBeSameAsCurrent',
              'Destination Location cannot be same as Current Location.'
            )
          );
          this.hubLoadingForm.get('destinationBranchId')?.setValue('', { emitEvent: false });
          this.selectedDestBranchData.set(null);
        }
      });
  }

  private onBranchChanged(branchId: string): void {
    if (!branchId) {
      this.selectedLocationBranchData.set(null);
    } else if (!this.selectedLocationBranchData() || this.selectedLocationBranchData()?.id !== branchId) {
      const existing = this.branchOptions.find(b => b.id === branchId);
      if (existing) {
        this.selectedLocationBranchData.set(existing);
      } else {
        this.fetchBranchDetails(branchId);
      }
    }

    const destId = this.hubLoadingForm.get('destinationBranchId')?.value;
    if (destId && branchId && destId === branchId) {
      this.hubLoadingForm.patchValue({ destinationBranchId: '' }, { emitEvent: false });
      this.selectedDestBranchData.set(null);
    }

    this.selectedBayData.set(null);
    this.hubLoadingForm.patchValue({ bayId: '' }, { emitEvent: false });

    this.eligibleConsignments.set([]);
    this.selectedCnIds.set(new Set());
    this.hasSearched.set(false);
  }

  private loadInitialBranchIfPresent(): void {
    const branchId =
      (this.hubLoadingForm?.get('branchId')?.value as string) ||
      localStorage.getItem('selectBranchId') ||
      '';
    if (branchId) {
      this.fetchBranchDetails(branchId);
    }
  }

  private fetchBranchDetails(branchId: string): void {
    if (!branchId) return;
    this.adminService
      .getLocation({
        page: 1,
        limit: 10,
        filters: { id: branchId },
        select: { id: true, nameCode: true, branchName: true, branchCode: true }
      })
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const match = res?.data?.data?.[0];
          if (!match) return;
          const updatedBranch = mapBranchOption(match);
          this.selectedLocationBranchData.set(updatedBranch);
          this.cacheBranchOption(updatedBranch);
        },
        error: (err: any) => {
          console.error('Error fetching initial branch:', err);
        }
      });
  }

  private cacheBranchOption(option: HubBranchOption | null): void {
    if (option?.id && !this.branchOptions.some(b => b.id === option.id)) {
      this.branchOptions.push(option);
    }
  }

  private resetToInitialState(): void {
    const initialBranch = getInitialBranchData();
    const storedBranchId = initialBranch?.id || localStorage.getItem('selectBranchId') || '';

    this.hubLoadingForm.reset(
      {
        branchId: storedBranchId,
        bayId: '',
        destinationBranchId: '',
        dateTime: new Date()
      },
      { emitEvent: false }
    );

    this.selectedDestBranchData.set(null);
    this.selectedBayData.set(null);
    this.selectedLocationBranchData.set(initialBranch);
    if (initialBranch) {
      this.branchOptions = [initialBranch];
      this.fetchBranchDetails(storedBranchId);
    } else {
      this.branchOptions = [];
    }

    this.hasSearched.set(false);
    this.eligibleConsignments.set([]);
    this.selectedCnIds.set(new Set());
  }
}
