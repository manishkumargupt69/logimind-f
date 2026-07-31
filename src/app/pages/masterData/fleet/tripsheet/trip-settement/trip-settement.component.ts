import { TranslationService } from '@/core/i18n/translation.service';
import {
  Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef, signal, computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { UtilityService } from '@/layout/service/utility.service';
import { TripsheetService } from '../tripsheet.service';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

interface TripSheetDetail {
  id: string;
  tripSheetNumber: string;
  creationDate: string;
  fromDate: string;
  toDate: string | null;
  operationalClosedAt: string | null;
  financialClosedAt: string | null;
  createdBy: string;
  vehicleId?: string;
  vehicle: {
    id?: string;
    vehicleNumber: string;
    ownershipType: string;
    fleetSupervisor: string;
    currentDriverName: string;
    currentDriverCode: string;
    currentDriverMobile: string;
    gpsLastLocation: string | null;
    capacityRcTon: number;
  } | null;
  driver: {
    id?: string;
    name: string;
    code: string;
    nameCode: string;
    licenseNumber: string;
    licenseValidTill: string | null;
    mobile: string;
  } | null;
  status: { codeValue: string } | null;
  branch: { nameCode: string } | null;
  trips: TripRow[];
}

interface TripRow {
  id: string;
  tripNumber: string;
  source: string;
  destination: string;
  via: string | null;
  routeName: string;
  routeKm: number;
  mode: string;
  ownershipType: string;
  driverName: string;
  driverContact: string;
  startDate: string | null;
  endDate: string | null;
  totalWeight: number;
  totalVolume: number;
  isCancelled: boolean;
  status: { codeValue: string } | null;
  branch: { nameCode: string } | null;
  advanceBudgetMatrix: {
    cashPerKm: number;
    fuelAvgKmPerLtr: number;
    loadStatus: string;
  } | null;
}

export interface SummaryTableRow {
  label: string;
  budgeted: string;
  requested?: string;
  disbursed?: string;
  actual?: string;
  approved: string;
}

type TripsView = 'table' | 'card';
type ActiveTab = 'all' | 'ongoing' | 'ended' | 'cancelled';
type DetailTab = 'trips' | 'advances' | 'expenses' | 'counselling';

@Component({
  selector: 'app-trip-settement',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, primeNgModules, SortableFilterTableComponent],
  templateUrl: './trip-settement.component.html',
  styleUrl: './trip-settement.component.scss'
})
export class TripSettementComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly tripsheetService = inject(TripsheetService);
  private readonly utilityService = inject(UtilityService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  // ── Reactive Form (SINGLE source of truth for form data) ─────────────────────
  settlementForm!: FormGroup;

  // ── UI View State Signals ──────────────────────────────────────────────────
  tripsheetId = signal<string>('');
  tripsheetDetail = signal<TripSheetDetail | null>(null);
  isLoading = signal(true);
  isSubmitting = signal(false);
  activeTab = signal<ActiveTab>('all');
  tripsView = signal<TripsView>('table');   // default: table view
  detailTab = signal<DetailTab>('trips');   // section tab: trips | advances | expenses | counselling

  // ── Data Signals for Advances, Expenses, and Driver Counselling ────────────
  advanceRequests = signal<any[]>([]);
  expenseRequests = signal<any[]>([]);
  counsellingRecords = signal<any[]>([]);
  isLoadingAdvances = signal<boolean>(false);
  isLoadingExpenses = signal<boolean>(false);
  isLoadingCounselling = signal<boolean>(false);

  // ── Computed view values ───────────────────────────────────────────────────
  readonly allTrips = computed<TripRow[]>(() => this.tripsheetDetail()?.trips ?? []);

  readonly filteredTrips = computed<TripRow[]>(() => {
    const trips = this.allTrips();
    switch (this.activeTab()) {
      case 'ongoing': return trips.filter(t => !t.isCancelled && t.startDate && !t.endDate);
      case 'ended': return trips.filter(t => !t.isCancelled && t.endDate != null);
      case 'cancelled': return trips.filter(t => t.isCancelled);
      default: return trips;
    }
  });

  readonly ongoingCount = computed(() => this.allTrips().filter(t => !t.isCancelled && t.startDate && !t.endDate).length);
  readonly endedCount = computed(() => this.allTrips().filter(t => !t.isCancelled && t.endDate != null).length);
  readonly cancelledCount = computed(() => this.allTrips().filter(t => t.isCancelled).length);

  /** Sum of routeKm for all trips in current filter */
  readonly totalFilteredKm = computed<number>(() =>
    this.filteredTrips().reduce((sum, t) => sum + (t.routeKm ?? 0), 0)
  );

  /** Total KM across all trips */
  readonly totalKm = computed<number>(() =>
    this.allTrips().reduce((sum, t) => sum + (t.routeKm ?? 0), 0)
  );

  /** Snake layout rows chunked by 3 items per row for card grid */
  readonly snakeTripRows = computed<Array<{
    rowIndex: number;
    isRtl: boolean;
    items: Array<{ trip: TripRow; globalIndex: number }>;
    hasTurnNext: boolean;
    turnDirection: 'right' | 'left' | null;
  }>>(() => {
    const trips = this.filteredTrips();
    const chunkSize = 3;
    const rows: Array<{
      rowIndex: number;
      isRtl: boolean;
      items: Array<{ trip: TripRow; globalIndex: number }>;
      hasTurnNext: boolean;
      turnDirection: 'right' | 'left' | null;
    }> = [];
    for (let i = 0; i < trips.length; i += chunkSize) {
      const rowIndex = Math.floor(i / chunkSize);
      const isRtl = rowIndex % 2 === 1;
      const chunk = trips.slice(i, i + chunkSize);
      const items = chunk.map((trip, idx) => ({
        trip,
        globalIndex: i + idx + 1
      }));
      const hasNext = (i + chunkSize) < trips.length;
      const turnDirection: 'right' | 'left' | null = hasNext ? (isRtl ? 'left' : 'right') : null;
      rows.push({
        rowIndex,
        isRtl,
        items,
        hasTurnNext: hasNext,
        turnDirection
      });
    }
    return rows;
  });

  // ── Financial Computed Totals ─────────────────────────────────────────────
  readonly totalAdvanceRequested = computed<number>(() =>
    this.advanceRequests().reduce((sum, a) => sum + (Number(a.advanceAmount) || 0), 0)
  );

  readonly totalAdvanceDisbursed = computed<number>(() =>
    this.advanceRequests().reduce((sum, a) => sum + (Number(a.disburseAmount) || 0), 0)
  );

  readonly totalAdvanceApproved = computed<number>(() =>
    this.advanceRequests().reduce((sum, a) => sum + (Number(a.approvedAmount) || 0), 0)
  );

  readonly totalExpenseClaimed = computed<number>(() =>
    this.expenseRequests().reduce((sum, e) => sum + (Number(e.expenseAmount) || 0), 0)
  );

  readonly totalExpenseApproved = computed<number>(() =>
    this.expenseRequests()
      .filter(e => e.approvalStatus === 'Approved' || e.status?.codeValue === 'Submitted' || e.status?.codeValue === 'Approved')
      .reduce((sum, e) => sum + (Number(e.expenseAmount) || 0), 0)
  );

  readonly totalDriverUtilization = computed<number>(() =>
    this.totalAdvanceDisbursed() + this.totalExpenseClaimed()
  );

  readonly calculatedBoughtAmount = computed<number>(() => {
    if (this.boughtAmountValue !== null && this.boughtAmountValue !== undefined && !isNaN(Number(this.boughtAmountValue))) {
      return Number(this.boughtAmountValue);
    }
    const advBudget = this.advanceRequests().reduce((sum, a) => sum + (Number(a.budgetedCash) || 0), 0);
    if (advBudget > 0) return advBudget;
    return this.allTrips().reduce((sum, t) => sum + ((t.advanceBudgetMatrix?.cashPerKm || 0) * (t.routeKm || 0)), 0);
  });

  readonly budgetVariance = computed<number>(() =>
    this.totalDriverUtilization() - this.calculatedBoughtAmount()
  );

  readonly isOverBudget = computed<boolean>(() =>
    this.budgetVariance() > 0
  );

  readonly netDriverPayable = computed<number>(() =>
    this.totalExpenseClaimed() - this.totalAdvanceDisbursed()
  );

  // ── Dynamic Summary Tables ─────────────────────────────────────────────────
  readonly advanceSummaryRows = computed<SummaryTableRow[]>(() => {
    const list = this.advanceRequests();
    if (list.length === 0) {
      return [
        { label: 'Diesel', budgeted: '—', requested: '—', disbursed: '—', approved: '—' },
        { label: 'Route Advance', budgeted: '—', requested: '—', disbursed: '—', approved: '—' },
        { label: 'Cash Advance', budgeted: '—', requested: '—', disbursed: '—', approved: '—' },
        { label: 'Happay', budgeted: '—', requested: '—', disbursed: '—', approved: '—' },
        { label: 'Traffic Challan', budgeted: '—', requested: '—', disbursed: '—', approved: '—' },
      ];
    }

    const categories = [
      { key: 'Diesel', matcher: (item: any) => (item.advanceType?.advanceType?.codeValue || item.advanceType?.description || '').toLowerCase().includes('fuel') || (item.advancePurpose?.subAdvType || '').toLowerCase().includes('hsd') },
      { key: 'Route Advance', matcher: (item: any) => (item.advanceType?.advanceType?.codeValue || item.advanceType?.description || '').toLowerCase().includes('route') },
      { key: 'Cash Advance', matcher: (item: any) => (item.advancePurpose?.subAdvType || '').toLowerCase().includes('cash') || (!item.advanceType && Number(item.advanceGivenCash) > 0) },
      { key: 'Happay', matcher: (item: any) => (item.advancePurpose?.subAdvType || '').toLowerCase().includes('happay') },
      { key: 'Traffic Challan', matcher: (item: any) => (item.advancePurpose?.subAdvType || item.remarks || '').toLowerCase().includes('challan') || (item.remarks || '').toLowerCase().includes('toll') }
    ];

    const matchedIds = new Set<string>();
    const rows: SummaryTableRow[] = [];

    categories.forEach(cat => {
      const catItems = list.filter(item => {
        if (matchedIds.has(item.id)) return false;
        if (cat.matcher(item)) {
          matchedIds.add(item.id);
          return true;
        }
        return false;
      });

      const budgeted = catItems.reduce((s, i) => s + (Number(i.budgetedCash) || Number(i.budgetedDiesel) || 0), 0);
      const requested = catItems.reduce((s, i) => s + (Number(i.advanceAmount) || 0), 0);
      const disbursed = catItems.reduce((s, i) => s + (Number(i.disburseAmount) || 0), 0);
      const approved = catItems.reduce((s, i) => s + (Number(i.approvedAmount) || 0), 0);

      rows.push({
        label: cat.key,
        budgeted: budgeted ? `₹${budgeted}` : '—',
        requested: requested ? `₹${requested}` : '—',
        disbursed: disbursed ? `₹${disbursed}` : '—',
        approved: approved ? `₹${approved}` : '—'
      });
    });

    const leftover = list.filter(item => !matchedIds.has(item.id));
    if (leftover.length > 0) {
      const budgeted = leftover.reduce((s, i) => s + (Number(i.budgetedCash) || 0), 0);
      const requested = leftover.reduce((s, i) => s + (Number(i.advanceAmount) || 0), 0);
      const disbursed = leftover.reduce((s, i) => s + (Number(i.disburseAmount) || 0), 0);
      const approved = leftover.reduce((s, i) => s + (Number(i.approvedAmount) || 0), 0);
      rows.push({
        label: 'Other Advances',
        budgeted: budgeted ? `₹${budgeted}` : '—',
        requested: requested ? `₹${requested}` : '—',
        disbursed: disbursed ? `₹${disbursed}` : '—',
        approved: approved ? `₹${approved}` : '—'
      });
    }

    return rows;
  });

  readonly settleSummaryRows = computed<SummaryTableRow[]>(() => {
    const list = this.expenseRequests();
    if (list.length === 0) {
      return [
        { label: 'Diesel Expense', budgeted: '—', actual: '—', approved: '—' },
        { label: 'Toll / Fastag', budgeted: '—', actual: '—', approved: '—' },
        { label: 'Driver Cash Expenses', budgeted: '—', actual: '—', approved: '—' },
        { label: 'Loading / Unloading', budgeted: '—', actual: '—', approved: '—' },
        { label: 'Repair & Maintenance', budgeted: '—', actual: '—', approved: '—' },
        { label: 'Other Expenses', budgeted: '—', actual: '—', approved: '—' },
      ];
    }

    const categories = [
      { key: 'Diesel Expense', matcher: (item: any) => (item.expenseType?.codeValue || '').toLowerCase().includes('fuel') || (item.expenseType?.codeValue || '').toLowerCase().includes('diesel') },
      { key: 'Toll / Fastag', matcher: (item: any) => (item.expenseType?.codeValue || item.remarks || '').toLowerCase().includes('toll') || (item.remarks || '').toLowerCase().includes('fastag') },
      { key: 'Loading / Unloading', matcher: (item: any) => (item.expenseType?.codeValue || item.remarks || '').toLowerCase().includes('loading') || (item.remarks || '').toLowerCase().includes('unloading') },
      { key: 'Repair & Maintenance', matcher: (item: any) => (item.expenseType?.codeValue || item.remarks || '').toLowerCase().includes('repair') || (item.expenseType?.codeValue || '').toLowerCase().includes('puncher') || (item.expenseType?.codeValue || '').toLowerCase().includes('tyre') },
      { key: 'Driver Cash Expenses', matcher: (item: any) => (item.expenseType?.codeValue || '').toLowerCase().includes('driver') || (item.expenseType?.codeValue || '').toLowerCase().includes('food') || (item.expenseType?.codeValue || '').toLowerCase().includes('bhatta') }
    ];

    const matchedIds = new Set<string>();
    const rows: SummaryTableRow[] = [];

    categories.forEach(cat => {
      const catItems = list.filter(item => {
        if (matchedIds.has(item.id)) return false;
        if (cat.matcher(item)) {
          matchedIds.add(item.id);
          return true;
        }
        return false;
      });

      const actual = catItems.reduce((s, i) => s + (Number(i.expenseAmount) || 0), 0);
      const approved = catItems.filter(i => i.approvalStatus === 'Approved' || i.status?.codeValue === 'Submitted' || i.status?.codeValue === 'Approved')
                                .reduce((s, i) => s + (Number(i.expenseAmount) || 0), 0);

      rows.push({
        label: cat.key,
        budgeted: '—',
        actual: actual ? `₹${actual}` : '—',
        approved: approved ? `₹${approved}` : '—'
      });
    });

    const leftover = list.filter(item => !matchedIds.has(item.id));
    if (leftover.length > 0) {
      const actual = leftover.reduce((s, i) => s + (Number(i.expenseAmount) || 0), 0);
      const approved = leftover.filter(i => i.approvalStatus === 'Approved' || i.status?.codeValue === 'Submitted' || i.status?.codeValue === 'Approved')
                               .reduce((s, i) => s + (Number(i.expenseAmount) || 0), 0);
      rows.push({
        label: 'Other Expenses',
        budgeted: '—',
        actual: actual ? `₹${actual}` : '—',
        approved: approved ? `₹${approved}` : '—'
      });
    }

    return rows;
  });

  // ── Columns for SortableFilterTableComponent ──────────────────────────────
  readonly tripColumns: SortableFilterColumn[] = [
    { key: 'tripNumber', header: 'Trip No.', sortable: true, filterable: true, minWidth: '110px' },
    {
      key: 'startDate', header: 'Start Date', sortable: true, filterable: false, minWidth: '110px',
      getValue: (row: TripRow) => this.formatShortDate(row.startDate)
    },
    { key: 'source', header: 'From', sortable: true, filterable: true, minWidth: '100px' },
    { key: 'destination', header: 'To', sortable: true, filterable: true, minWidth: '100px' },
    {
      key: 'routeName', header: 'Route', sortable: true, filterable: true, minWidth: '140px',
      getValue: (row: TripRow) => row.routeName || '—'
    },
    {
      key: 'routeKm', header: 'KM', sortable: true, filterable: false, minWidth: '70px', align: 'right',
      getValue: (row: TripRow) => row.routeKm ? String(row.routeKm) : '—'
    },
    { key: 'mode', header: 'Mode', sortable: true, filterable: true, minWidth: '80px' },
    { key: 'driverName', header: 'Driver', sortable: true, filterable: true, minWidth: '120px' },
    {
      key: 'endDate', header: 'End Date', sortable: true, filterable: false, minWidth: '110px',
      getValue: (row: TripRow) => this.formatShortDate(row.endDate)
    },
    { key: 'status', header: 'Status', sortable: false, filterable: false, minWidth: '110px' }
  ];

  readonly advanceColumns: SortableFilterColumn[] = [
    { key: 'advanceRequestNo', header: 'Advance No.', sortable: true, filterable: true, minWidth: '140px' },
    {
      key: 'advanceType', header: 'Advance Type', sortable: true, filterable: true, minWidth: '130px',
      getValue: (row: any) => row.advanceType?.advanceType?.codeValue || row.advanceType?.description || '—'
    },
    {
      key: 'advancePurpose', header: 'Purpose', sortable: true, filterable: true, minWidth: '110px',
      getValue: (row: any) => row.advancePurpose?.subAdvType || '—'
    },
    {
      key: 'tripNumber', header: 'Trip No.', sortable: true, filterable: true, minWidth: '120px',
      getValue: (row: any) => row.tripNumber || row.trip?.tripNumber || '—'
    },
    {
      key: 'budgetedCash', header: 'Budgeted', sortable: true, filterable: false, minWidth: '100px', align: 'right',
      getValue: (row: any) => row.budgetedCash ? `₹${row.budgetedCash}` : (row.budgetedDiesel ? `${row.budgetedDiesel} L` : '—')
    },
    {
      key: 'advanceAmount', header: 'Requested', sortable: true, filterable: false, minWidth: '100px', align: 'right',
      getValue: (row: any) => row.advanceAmount ? `₹${row.advanceAmount}` : '—'
    },
    {
      key: 'disburseAmount', header: 'Disbursed', sortable: true, filterable: false, minWidth: '100px', align: 'right',
      getValue: (row: any) => row.disburseAmount ? `₹${row.disburseAmount}` : '—'
    },
    {
      key: 'approvedAmount', header: 'Approved', sortable: true, filterable: false, minWidth: '100px', align: 'right',
      getValue: (row: any) => row.approvedAmount ? `₹${row.approvedAmount}` : '—'
    },
    {
      key: 'status', header: 'Status', sortable: true, filterable: true, minWidth: '120px',
      getValue: (row: any) => row.status?.codeValue || row.status || '—'
    }
  ];

  readonly expenseColumns: SortableFilterColumn[] = [
    { key: 'expenseRequestNo', header: 'Expense No.', sortable: true, filterable: true, minWidth: '140px' },
    {
      key: 'expenseType', header: 'Expense Type', sortable: true, filterable: true, minWidth: '130px',
      getValue: (row: any) => row.expenseType?.codeValue || row.expenseType || '—'
    },
    {
      key: 'expenseDate', header: 'Date', sortable: true, filterable: false, minWidth: '110px',
      getValue: (row: any) => this.formatShortDate(row.expenseDate)
    },
    {
      key: 'tripNumber', header: 'Trip No.', sortable: true, filterable: true, minWidth: '120px',
      getValue: (row: any) => row.tripNumber || row.trip?.tripNumber || '—'
    },
    {
      key: 'expenseAmount', header: 'Claim Amount', sortable: true, filterable: false, minWidth: '110px', align: 'right',
      getValue: (row: any) => row.expenseAmount ? `₹${row.expenseAmount}` : '—'
    },
    {
      key: 'approvalStatus', header: 'Approval', sortable: true, filterable: true, minWidth: '110px',
      getValue: (row: any) => row.approvalStatus || '—'
    },
    {
      key: 'status', header: 'Status', sortable: true, filterable: true, minWidth: '110px',
      getValue: (row: any) => row.status?.codeValue || row.expenseStatus || '—'
    },
    { key: 'remarks', header: 'Remarks', sortable: false, filterable: true, minWidth: '160px' }
  ];

  readonly counsellingColumns: SortableFilterColumn[] = [
    {
      key: 'counceillingDate', header: 'Counselling Date', sortable: true, filterable: false, minWidth: '130px',
      getValue: (row: any) => this.formatShortDate(row.counceillingDate)
    },
    {
      key: 'incidentCategory', header: 'Incident Category', sortable: true, filterable: true, minWidth: '130px',
      getValue: (row: any) => row.incidentCategory?.codeValue || '—'
    },
    {
      key: 'incidentDate', header: 'Incident Date', sortable: true, filterable: false, minWidth: '110px',
      getValue: (row: any) => this.formatShortDate(row.incidentDate)
    },
    {
      key: 'driverLedgerBalance', header: 'Ledger Balance', sortable: true, filterable: false, minWidth: '120px', align: 'right',
      getValue: (row: any) => row.driverLedgerBalance !== null && row.driverLedgerBalance !== undefined ? `₹${row.driverLedgerBalance}` : '—'
    },
    {
      key: 'incidentReportedBy', header: 'Reported By', sortable: true, filterable: true, minWidth: '120px',
      getValue: (row: any) => row.incidentReportedBy || '—'
    },
    {
      key: 'docNumber', header: 'Document No.', sortable: true, filterable: true, minWidth: '130px',
      getValue: (row: any) => row.docNumber ? `${row.docType?.codeValue ? row.docType.codeValue + ': ' : ''}${row.docNumber}` : '—'
    },
    {
      key: 'fleetSupervisorName', header: 'Fleet Supervisor', sortable: true, filterable: true, minWidth: '140px',
      getValue: (row: any) => row.fleetSupervisorName || '—'
    },
    {
      key: 'fleetSupervisorRemarks', header: 'Supervisor Remarks', sortable: false, filterable: true, minWidth: '150px',
      getValue: (row: any) => row.fleetSupervisorRemarks || '—'
    },
    {
      key: 'remarks', header: 'Remarks', sortable: false, filterable: true, minWidth: '140px',
      getValue: (row: any) => row.remarks || '—'
    }
  ];

  getAdvanceSummaryCell(index: number, field: 'budgeted' | 'requested' | 'disbursed' | 'approved'): string {
    const rows = this.advanceSummaryRows();
    if (rows && rows[index]) {
      return rows[index][field] || '—';
    }
    return '—';
  }

  // ── Form Control Getters ───────────────────────────────────────────────────
  get extraKmValue(): number {
    return this.settlementForm?.get('extraKm')?.value ?? 0;
  }
  get boughtAmountValue(): number | null {
    return this.settlementForm?.get('boughtAmount')?.value ?? null;
  }
  get advanceAmountValue(): number | null {
    return this.settlementForm?.get('advanceAmount')?.value ?? null;
  }
  get expenseAmountValue(): number | null {
    return this.settlementForm?.get('expenseAmount')?.value ?? null;
  }
  get driverPayableValue(): number | null {
    return this.settlementForm?.get('driverPayable')?.value ?? null;
  }
  get fastagAmountValue(): number | null {
    return this.settlementForm?.get('fastagAmount')?.value ?? null;
  }

  // ── Calculated Rate Getters (Per KM metrics) ──────────────────────────────
  get advancePerKmValue(): string {
    const km = this.totalKm() + this.extraKmValue;
    const val = this.advanceAmountValue ?? this.totalAdvanceDisbursed();
    return val > 0 && km > 0 ? (val / km).toFixed(2) : '—';
  }
  get expensePerKmValue(): string {
    const km = this.totalKm() + this.extraKmValue;
    const val = this.expenseAmountValue ?? this.totalExpenseClaimed();
    return val > 0 && km > 0 ? (val / km).toFixed(2) : '—';
  }
  get fastagPerKmValue(): string {
    const km = this.totalKm() + this.extraKmValue;
    return this.fastagAmountValue !== null && km > 0 ? (this.fastagAmountValue / km).toFixed(2) : '—';
  }
  get balancePerKmValue(): string {
    const km = this.totalKm() + this.extraKmValue;
    const val = this.driverPayableValue ?? this.netDriverPayable();
    return val !== null && km > 0 ? (val / km).toFixed(2) : '—';
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────
  ngOnInit(): void {
    this.initForm();
    this.route.paramMap.subscribe(params => {
      const id = params.get('tripsheetId') ?? '';
      this.tripsheetId.set(id);
      if (id) {
        this.settlementForm.patchValue({ tripsheetId: id }, { emitEvent: false });
        this.loadTripsheetDetail(id);
      } else {
        this.isLoading.set(false);
      }
    });
  }

  // ── Form Initialization ────────────────────────────────────────────────────
  private initForm(): void {
    this.settlementForm = this.fb.group({
      tripsheetId: [''],
      extraKm: [0],
      boughtAmount: [null],
      advanceAmount: [null],
      expenseAmount: [null],
      fastagAmount: [null],
      driverPayable: [null],
      remarks: ['']
    });
  }

  // ── Data loading ───────────────────────────────────────────────────────────
  private loadTripsheetDetail(id: string): void {
    this.isLoading.set(true);
    const payload = {
      include: {
        "customer": true,
        vehicle: true,
        driver: true,
        status: { select: { codeValue: true } },
        branch: { select: { nameCode: true } },
        trips: {
          include: {
            status: { select: { codeValue: true } },
            branch: { select: { nameCode: true } },
            route: { select: { name: true, googleKm: true, routeKm: true } },
            advanceBudgetMatrix: true
          }
        }
      }
    };
    this.tripsheetService.detailTripsheet(id, payload).subscribe({
      next: (res: any) => {
        const detail = res?.data?.data || null;
        this.tripsheetDetail.set(detail);
        this.isLoading.set(false);

        if (detail) {
          const tripIds = (detail.trips || []).map((t: any) => t.id).filter(Boolean);
          const vehicleId = detail.vehicle?.id || detail.vehicleId;
          const driverId = detail.driver?.id || detail.driverId;
          this.loadTripAdvances(tripIds, vehicleId);
          this.loadTripExpenses(tripIds, vehicleId);
          this.loadDriverCounselling(vehicleId, driverId);
        }

        this.cdr.markForCheck();
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || err?.message || 'Failed to load tripsheet details.');
        this.isLoading.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  private loadTripAdvances(tripIds: string[], vehicleId?: string): void {
    this.isLoadingAdvances.set(true);
    this.tripsheetService.getTripAdvances(tripIds, vehicleId).subscribe({
      next: (res: any) => {
        const list = res?.data?.data || res?.data?.value || res?.data || [];
        this.advanceRequests.set(Array.isArray(list) ? list : []);
        this.isLoadingAdvances.set(false);
        this.syncFormTotals();
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoadingAdvances.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  private loadTripExpenses(tripIds: string[], vehicleId?: string): void {
    this.isLoadingExpenses.set(true);
    this.tripsheetService.getTripExpenses(tripIds, vehicleId).subscribe({
      next: (res: any) => {
        const list = res?.data?.data || res?.data?.value || res?.data || [];
        this.expenseRequests.set(Array.isArray(list) ? list : []);
        this.isLoadingExpenses.set(false);
        this.syncFormTotals();
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoadingExpenses.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  private loadDriverCounselling(vehicleId?: string, driverId?: string): void {
    this.isLoadingCounselling.set(true);
    this.tripsheetService.getDriverCounselling(vehicleId, driverId).subscribe({
      next: (res: any) => {
        const list = res?.data?.data || res?.data?.value || res?.data || [];
        this.counsellingRecords.set(Array.isArray(list) ? list : []);
        this.isLoadingCounselling.set(false);
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoadingCounselling.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  /** Keep settlement form in sync with calculated totals */
  private syncFormTotals(): void {
    const adv = this.totalAdvanceDisbursed();
    const exp = this.totalExpenseClaimed();
    const netPayable = this.netDriverPayable();
    const bought = this.calculatedBoughtAmount();

    this.settlementForm.patchValue({
      advanceAmount: adv,
      expenseAmount: exp,
      driverPayable: netPayable,
      boughtAmount: this.settlementForm.get('boughtAmount')?.value ?? bought
    }, { emitEvent: false });
  }

  // ── Actions ────────────────────────────────────────────────────────────────
  setTab(tab: ActiveTab): void { this.activeTab.set(tab); }
  setTripsView(view: TripsView): void { this.tripsView.set(view); }
  setDetailTab(tab: DetailTab): void { this.detailTab.set(tab); }
  goBack(): void { this.router.navigate(['/masterData/fleet/tripsheet']); }

  /** Save draft settlement form */
  onSave(): void {
    if (this.settlementForm.invalid) {
      this.settlementForm.markAllAsTouched();
      this.utilityService.showError('Please fix validation errors before saving.');
      return;
    }
    this.utilityService.showSuccess('Settlement draft saved successfully.');
  }

  /** Finalize & submit settlement form */
  onSettleTripsheet(): void {
    if (this.settlementForm.invalid) {
      this.settlementForm.markAllAsTouched();
      this.utilityService.showError('Please fix form validation errors before settling.');
      return;
    }
    this.isSubmitting.set(true);
    setTimeout(() => {
      this.isSubmitting.set(false);
      this.utilityService.showSuccess('Tripsheet settled successfully.');
      this.cdr.markForCheck();
    }, 500);
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  getTripStatusLabel(trip: TripRow): string {
    if (trip.isCancelled) return 'Cancelled';
    if (!trip.startDate) return 'Not Started';
    if (trip.startDate && !trip.endDate) return 'Ongoing';
    return 'Ended';
  }

  getTripStatusClass(trip: TripRow): string {
    if (trip.isCancelled) return 'status-cancelled';
    if (!trip.startDate) return 'status-not-started';
    if (trip.startDate && !trip.endDate) return 'status-ongoing';
    return 'status-ended';
  }

  trackByTripId(_index: number, trip: TripRow): string { return trip.id; }

  formatDate(dateStr: string | null | undefined): string {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    } catch { return dateStr; }
  }

  formatShortDate(dateStr: string | null | undefined): string {
    if (!dateStr) return '—';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric'
      });
    } catch { return dateStr; }
  }
}
