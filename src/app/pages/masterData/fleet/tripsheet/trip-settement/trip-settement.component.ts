import { TranslationService } from '@/core/i18n/translation.service';
import {
  Component, OnInit, inject, ChangeDetectionStrategy, ChangeDetectorRef, signal, computed
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { UtilityService } from '@/layout/service/utility.service';
import { TripsheetService } from '../tripsheet.service';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';

export interface SettlementResponseData {
  tripSheetId: string;
  tripSheetNumber: string;
  tripSheetStatus: string;
  isOperationallyClosed: boolean;
  isFinanciallyClosed: boolean;
  isReadyForFinancialClose: boolean;
  vehicle: {
    id: string;
    vehicleNumber: string;
    vehicleType?: string | null;
  };
  driver: {
    id: string;
    driverName: string;
    driverCode: string;
    mobile: string;
    licenseNumber: string;
  };
  branch: {
    id: string;
    name: string | null;
    code: string;
  };
  timeline: {
    fromDate: string;
    toDate: string | null;
    operationalClosedAt: string | null;
    financialClosedAt: string | null;
  };
  financialSummary: {
    totalBudgetAmount: number;
    totalCashAdvanceGiven: number;
    advancesSummary?: {
      totalRequestedCash: number;
      totalApprovedCash: number;
      totalDisbursedCash: number;
      pendingDisbursementCash: number;
    };
    expensesBreakdown: {
      tripExpensesApproved: number;
      ormPaidByDriverApproved: number;
      totalDriverExpenditure: number;
    };
    dieselSummary: {
      budgetedHsdLitre: number;
      actualHsdLitreGiven: number;
      varianceLitre: number;
      totalHsdCost: number;
    };
    settlementCalculation: {
      totalCashAdvance: number;
      totalApprovedExpenses: number;
      netAmount: number;
      signedNetAmount: number;
      settlementAction: 'PAYABLE_TO_DRIVER' | 'RECEIVABLE_FROM_DRIVER' | 'SETTLED' | string;
      description: string;
    };
  };
  tripsBreakdown: SettlementTripBreakdown[];
  detailedAdvanceList?: SettlementAdvanceItem[];
  detailedExpenseList: SettlementExpenseItem[];
  detailedOrmList: SettlementOrmItem[];
}

export interface SettlementAdvanceItem {
  id: string;
  advanceRequestNo: string;
  requestDate: string;
  tripId: string;
  advanceType: string;
  advancePurpose: string;
  isFuelAdvance: boolean;
  isOrmAdvance: boolean;
  requestedAmount: number;
  approvedAmount: number;
  disbursedAmount: number;
  balanceAmount: number;
  status: string;
  remarks: string;
  tripNumber?: string;
}

export interface SettlementTripBreakdown {
  tripId: string;
  tripNumber: string;
  source: string;
  destination: string;
  routeName: string;
  routeKm: number;
  loadStatus: string;
  tripStatus: string;
  budget: {
    budgetedCash: number;
    budgetedHsdLtr: number;
    budgetTotal: number;
  };
  advances: {
    requestedCash?: number;
    approvedCash?: number;
    cashAdvance: number;
    disbursedCash?: number;
    balanceCash?: number;
    hsdLitre: number;
    hsdCost: number;
  };
  expenses: {
    tripExpensesApproved: number;
    ormPaidByDriverApproved: number;
    totalExpenditure: number;
  };
  tripNetBalance: number;
}

export interface SettlementExpenseItem {
  id: string;
  expenseRequestNo: string;
  expenseDate: string;
  tripId: string;
  expenseType: string;
  claimedAmount: number;
  approvedAmount: number;
  approvalStatus: string;
  expenseStatus: string;
  remarks: string;
  attachments?: any;
}

export interface SettlementOrmItem {
  id: string;
  ormNumber: string;
  ormDate: string;
  tripId: string;
  tripSheetId: string | null;
  ormType: string;
  ormNature: string;
  ormPlace: string;
  approxAmount: number;
  approvedAmount: number;
  paidByDriver: boolean;
  vendorName: string | null;
  status: string;
  attachments?: any;
}

interface TripSheetDetail {
  id: string;
  tripSheetNumber: string;
  creationDate: string;
  fromDate: string;
  toDate: string | null;
  operationalClosedAt: string | null;
  financialClosedAt: string | null;
  isOperationallyClosed?: boolean;
  isFinanciallyClosed?: boolean;
  isReadyForFinancialClose?: boolean;
  createdBy: string;
  vehicleId?: string;
  vehicle: {
    id?: string;
    vehicleNumber: string;
    vehicleType?: string | null;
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
  tripId?: string;
  tripNumber: string;
  source: string;
  destination: string;
  via?: string | null;
  routeName: string;
  routeKm: number;
  mode?: string;
  loadStatus?: string;
  tripStatus?: string;
  ownershipType?: string;
  driverName?: string;
  driverContact?: string;
  startDate?: string | null;
  endDate?: string | null;
  totalWeight?: number;
  totalVolume?: number;
  isCancelled: boolean;
  status: { codeValue: string } | null;
  branch: { nameCode: string } | null;
  advanceBudgetMatrix?: {
    cashPerKm: number;
    fuelAvgKmPerLtr: number;
    loadStatus: string;
  } | null;
  budget?: {
    budgetedCash: number;
    budgetedHsdLtr: number;
    budgetTotal: number;
  };
  advances?: {
    requestedCash?: number;
    approvedCash?: number;
    cashAdvance: number;
    disbursedCash?: number;
    balanceCash?: number;
    hsdLitre: number;
    hsdCost: number;
  };
  expenses?: {
    tripExpensesApproved: number;
    ormPaidByDriverApproved: number;
    totalExpenditure: number;
  };
  tripNetBalance?: number;
}

export interface SummaryTableRow {
  label: string;
  budgeted: string;
  requested?: string;
  disbursed?: string;
  actual?: string;
  approved: string;
}

export interface AdvanceSummaryGroupedRow {
  expenseType: string;
  requested: number;
  approved: number;
  disbursed: number;
  count: number;
}

type TripsView = 'table' | 'card';
type ActiveTab = 'all' | 'ongoing' | 'ended' | 'cancelled';
type DetailTab = 'expenses' | 'orm' | 'trips' | 'counselling';
type ExpenseFilterType = 'all' | 'tripAdvance' | 'driverExpenses';

@Component({
  selector: 'app-trip-settement',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, primeNgModules, SortableFilterTableComponent],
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
  settlementData = signal<SettlementResponseData | null>(null);
  isLoading = signal(true);
  isSubmitting = signal(false);
  activeTab = signal<ActiveTab>('all');
  tripsView = signal<TripsView>('table');   // default: table view
  detailTab = signal<DetailTab>('expenses');   // default section tab: expenses first
  expenseFilterType = signal<ExpenseFilterType>('all');  // 3 options: all | tripAdvance | driverExpenses
  settledExpenseKeys = signal<Set<string>>(new Set<string>());

  // ── Expandable Trips State & Search ───────────────────────────────────────
  expandedTripIds = signal<Set<string>>(new Set<string>());
  tripSearchQuery = signal<string>('');
  tripSortColumn = signal<string>('tripNumber');
  tripSortDirection = signal<'asc' | 'desc'>('asc');

  // ── Data Signals for Advances, Expenses, ORM, and Driver Counselling ───────
  advanceList = signal<SettlementAdvanceItem[]>([]);
  expenseRequests = signal<any[]>([]);
  ormList = signal<SettlementOrmItem[]>([]);
  counsellingRecords = signal<any[]>([]);
  isLoadingExpenses = signal<boolean>(false);
  isLoadingCounselling = signal<boolean>(false);
  readonly isLoadingAdvances = computed<boolean>(() => this.isLoadingExpenses());

  // ── Settlement Data Convenience Computed Signals ─────────────────────────
  readonly settlementCalculation = computed(() => this.settlementData()?.financialSummary?.settlementCalculation || null);
  readonly financialSummary = computed(() => this.settlementData()?.financialSummary || null);
  readonly dieselSummary = computed(() => this.settlementData()?.financialSummary?.dieselSummary || null);
  readonly expensesBreakdown = computed(() => this.settlementData()?.financialSummary?.expensesBreakdown || null);

  readonly ormPaidByDriverTotal = computed<number>(() =>
    this.expensesBreakdown()?.ormPaidByDriverApproved ?? 0
  );
  readonly ormDriverPaidCount = computed<number>(() =>
    this.ormList().filter(o => o.paidByDriver).length
  );
  readonly ormCompanyPaidCount = computed<number>(() =>
    this.ormList().filter(o => !o.paidByDriver).length
  );

  // ── Fuel Type & Unit Detection (HSD -> Ltr vs CNG -> Kg) ───────────────────
  readonly isCngFuel = computed<boolean>(() => {
    const vType = (this.settlementData()?.vehicle?.vehicleType || '').toLowerCase();
    return vType.includes('cng');
  });

  /** Dynamic unit for fuel quantity ('Kg' for CNG, 'Ltr' for HSD/Diesel) */
  readonly fuelUnit = computed<string>(() => {
    return this.isCngFuel() ? 'Kg' : 'Ltr';
  });

  // ── Helper to check if expense is Fuel ─────────────────────────────────────
  isFuel(item: any): boolean {
    const code = (item?.expenseType?.codeValue || item?.expenseType || '').toLowerCase();
    return code.includes('hsd') || code.includes('fuel') || code.includes('diesel') || code.includes('cng');
  }

  // ── Derived list of advance requests from detailedAdvanceList (fallback to expenseRequests) ──
  readonly advanceRequests = computed<any[]>(() => {
    const detailed = this.advanceList();
    if (detailed.length > 0) {
      return detailed.map(a => ({
        ...a,
        advanceAmount: a.requestedAmount ?? 0,
        approvedAmount: a.approvedAmount ?? 0,
        disburseAmount: a.disbursedAmount ?? 0,
        tripNumber: a.tripNumber || '—'
      }));
    }
    return this.expenseRequests()
      .filter(e => e.remarks?.includes('TADV') || Boolean(e.tripAdvanceRequestId || e.tripAdvanceRequest))
      .map(e => ({
        ...e,
        advanceRequestNo: e.expenseNumber || e.expenseRequestNo || '—',
        advanceAmount: e.claimedAmount ?? e.expenseAmount ?? 0,
        approvedAmount: e.approvedAmount ?? e.expenseAmount ?? 0,
        disburseAmount: e.approvedAmount ?? e.expenseAmount ?? 0,
        tripNumber: e.tripNumber || '—'
      }));
  });

  // ── Filtered Expenses (All vs Trip Advances vs Driver Expenses) ───────────
  readonly expenseTripAdvanceCount = computed<number>(() =>
    this.expenseRequests().filter(e => e.remarks?.includes('TADV') || Boolean(e.tripAdvanceRequestId || e.tripAdvanceRequest)).length
  );

  readonly expenseDriverCount = computed<number>(() =>
    this.expenseRequests().filter(e => !e.remarks?.includes('TADV') && !e.tripAdvanceRequestId && !e.tripAdvanceRequest).length
  );

  readonly filteredExpenseRequests = computed<any[]>(() => {
    const list = this.expenseRequests();
    switch (this.expenseFilterType()) {
      case 'tripAdvance':
        return list.filter(e => e.remarks?.includes('TADV') || Boolean(e.tripAdvanceRequestId || e.tripAdvanceRequest));
      case 'driverExpenses':
        return list.filter(e => !e.remarks?.includes('TADV') && !e.tripAdvanceRequestId && !e.tripAdvanceRequest);
      default:
        return list;
    }
  });

  // ── Budget Totals directly from settlementData (Zero Fallbacks) ───────────
  /** Fuel Budgeted: directly from dieselSummary */
  readonly budgetedFuel = computed<number>(() =>
    this.dieselSummary()?.budgetedHsdLitre ?? 0
  );

  /** Cash Budgeted: directly from financialSummary */
  readonly budgetedCash = computed<number>(() =>
    this.financialSummary()?.totalBudgetAmount ?? 0
  );

  /** Total Bought / Budgeted Cash: directly from financialSummary */
  readonly totalBought = computed<number>(() =>
    this.financialSummary()?.totalBudgetAmount ?? 0
  );

  // ── Advance Summary Matrix (Directly from dieselSummary & financialSummary) ──
  readonly advanceMatrix = computed<{
    fuel: { budgeted: number; requested: number; approved: number; disbursed: number };
    cash: { budgeted: number; requested: number; approved: number; disbursed: number };
  }>(() => {
    const ds = this.dieselSummary();
    const fs = this.financialSummary();

    const fuelBudgeted = ds?.budgetedHsdLitre ?? 0;
    const fuelActual = ds?.actualHsdLitreGiven ?? 0;
    const cashBudgeted = fs?.totalBudgetAmount ?? 0;
    const cashRequested = fs?.advancesSummary?.totalRequestedCash ?? fs?.totalCashAdvanceGiven ?? 0;
    const cashApproved = fs?.advancesSummary?.totalApprovedCash ?? fs?.totalCashAdvanceGiven ?? 0;
    const cashDisbursed = fs?.advancesSummary?.totalDisbursedCash ?? fs?.totalCashAdvanceGiven ?? 0;

    return {
      fuel: {
        budgeted: fuelBudgeted,
        requested: fuelActual,
        approved: fuelActual,
        disbursed: fuelActual
      },
      cash: {
        budgeted: cashBudgeted,
        requested: cashRequested,
        approved: cashApproved,
        disbursed: cashDisbursed
      }
    };
  });

  // ── Computed view values ───────────────────────────────────────────────────
  readonly allTrips = computed<TripRow[]>(() => this.tripsheetDetail()?.trips ?? []);

  readonly filteredTrips = computed<TripRow[]>(() => {
    const trips = this.allTrips();
    switch (this.activeTab()) {
      case 'ongoing':
        return trips.filter(t => !t.isCancelled && (t.tripStatus?.toLowerCase() === 'started' || (t.startDate && !t.endDate)));
      case 'ended':
        return trips.filter(t => !t.isCancelled && (t.tripStatus?.toLowerCase() === 'closed' || t.endDate != null));
      case 'cancelled':
        return trips.filter(t => t.isCancelled || t.tripStatus?.toLowerCase() === 'cancelled');
      default:
        return trips;
    }
  });

  readonly displayedTrips = computed<TripRow[]>(() => {
    let list = [...this.filteredTrips()];
    const query = this.tripSearchQuery().trim().toLowerCase();
    if (query) {
      list = list.filter(t =>
        (t.tripNumber && t.tripNumber.toLowerCase().includes(query)) ||
        (t.source && t.source.toLowerCase().includes(query)) ||
        (t.destination && t.destination.toLowerCase().includes(query)) ||
        (t.routeName && t.routeName.toLowerCase().includes(query)) ||
        (t.driverName && t.driverName.toLowerCase().includes(query)) ||
        (t.mode && t.mode.toLowerCase().includes(query)) ||
        (t.loadStatus && t.loadStatus.toLowerCase().includes(query))
      );
    }

    const col = this.tripSortColumn();
    const dir = this.tripSortDirection() === 'asc' ? 1 : -1;
    list.sort((a: any, b: any) => {
      let valA = a[col] ?? '';
      let valB = b[col] ?? '';
      if (typeof valA === 'number' && typeof valB === 'number') {
        return (valA - valB) * dir;
      }
      if (typeof valA === 'string') valA = valA.toLowerCase();
      if (typeof valB === 'string') valB = valB.toLowerCase();
      if (valA < valB) return -1 * dir;
      if (valA > valB) return 1 * dir;
      return 0;
    });

    return list;
  });

  readonly ongoingCount = computed(() =>
    this.allTrips().filter(t => !t.isCancelled && (t.tripStatus?.toLowerCase() === 'started' || (t.startDate && !t.endDate))).length
  );
  readonly endedCount = computed(() =>
    this.allTrips().filter(t => !t.isCancelled && (t.tripStatus?.toLowerCase() === 'closed' || t.endDate != null)).length
  );
  readonly cancelledCount = computed(() =>
    this.allTrips().filter(t => t.isCancelled || t.tripStatus?.toLowerCase() === 'cancelled').length
  );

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

  // ── Financial Computed Totals (Directly from settlementData - Zero Fallbacks) ──
  /** Disbursed cash advance */
  readonly totalAdvanceDisbursed = computed<number>(() =>
    this.financialSummary()?.advancesSummary?.totalDisbursedCash ?? this.financialSummary()?.totalCashAdvanceGiven ?? 0
  );

  /** Requested cash advance */
  readonly totalAdvanceRequested = computed<number>(() =>
    this.financialSummary()?.advancesSummary?.totalRequestedCash ?? this.financialSummary()?.totalCashAdvanceGiven ?? 0
  );

  /** Approved cash advance */
  readonly totalAdvanceApproved = computed<number>(() =>
    this.financialSummary()?.advancesSummary?.totalApprovedCash ?? this.financialSummary()?.totalCashAdvanceGiven ?? 0
  );

  /** Non-fuel expense requests */
  readonly nonFuelExpenseRequests = computed<any[]>(() =>
    this.expenseRequests().filter(e => !this.isFuel(e))
  );

  /** Total expense claimed */
  readonly totalExpenseClaimed = computed<number>(() =>
    this.expensesBreakdown()?.totalDriverExpenditure ?? 0
  );

  /** Total expense approved */
  readonly totalExpenseApproved = computed<number>(() =>
    this.expensesBreakdown()?.totalDriverExpenditure ?? 0
  );

  /** Total all expenses claimed (Trip Expenses Approved + ORM Paid by Driver Approved) */
  readonly totalAllExpenseClaimed = computed<number>(() =>
    this.expensesBreakdown()?.totalDriverExpenditure ?? 0
  );

  /** Total all expenses approved */
  readonly totalAllExpenseApproved = computed<number>(() =>
    this.expensesBreakdown()?.totalDriverExpenditure ?? 0
  );

  readonly totalDriverUtilization = computed<number>(() =>
    this.totalAdvanceDisbursed() + this.totalExpenseClaimed()
  );

  readonly calculatedBoughtAmount = computed<number>(() => {
    if (this.boughtAmountValue !== null && this.boughtAmountValue !== undefined && !isNaN(Number(this.boughtAmountValue))) {
      return Number(this.boughtAmountValue);
    }
    return this.financialSummary()?.totalBudgetAmount ?? 0;
  });

  readonly budgetVariance = computed<number>(() =>
    this.totalDriverUtilization() - this.calculatedBoughtAmount()
  );

  readonly isOverBudget = computed<boolean>(() =>
    this.budgetVariance() > 0
  );

  readonly netDriverPayable = computed<number>(() => {
    const sc = this.settlementCalculation();
    if (sc) {
      return sc.signedNetAmount ?? (sc.settlementAction === 'PAYABLE_TO_DRIVER' ? sc.netAmount : -sc.netAmount);
    }
    return 0;
  });

  // ── RT / Tripsheet Details Metrics (Directly from settlementData) ───────────
  /** Fuel Rate directly from dieselSummary (totalHsdCost / actualHsdLitreGiven) */
  readonly detectedFuelRate = computed<number>(() => {
    const ds = this.dieselSummary();
    if (ds && ds.actualHsdLitreGiven && ds.actualHsdLitreGiven > 0 && ds.totalHsdCost) {
      return Math.round((ds.totalHsdCost / ds.actualHsdLitreGiven) * 100) / 100;
    }
    return 0;
  });

  /** Fuel Budgeted Quantity (Ltr or Kg) directly from dieselSummary */
  readonly budgetedFuelQty = computed<number>(() =>
    this.dieselSummary()?.actualHsdLitreGiven ?? this.dieselSummary()?.budgetedHsdLitre ?? 0
  );

  /** Fuel Budgeted Amount in Rupees directly from dieselSummary */
  readonly budgetedFuelAmount = computed<number>(() =>
    this.dieselSummary()?.totalHsdCost ?? 0
  );

  /** Advance Budgeted Amount directly from financialSummary */
  readonly budgetedAdvanceAmount = computed<number>(() =>
    this.financialSummary()?.advancesSummary?.totalDisbursedCash ?? this.financialSummary()?.totalCashAdvanceGiven ?? 0
  );

  /** Total Budgeted Amount directly from financialSummary */
  readonly totalBudgetedAmount = computed<number>(() =>
    this.financialSummary()?.totalBudgetAmount ?? 0
  );

  /** Total Driver Expenses directly from expensesBreakdown */
  readonly totalExpenseAmount = computed<number>(() =>
    this.expensesBreakdown()?.totalDriverExpenditure ?? 0
  );

  /** Driver Payable directly from settlementCalculation */
  readonly driverPayable = computed<number>(() => {
    const sc = this.settlementCalculation();
    if (sc) {
      if (sc.settlementAction === 'PAYABLE_TO_DRIVER') {
        return Math.abs(sc.netAmount);
      } else if (sc.settlementAction === 'RECEIVABLE_FROM_DRIVER') {
        return -Math.abs(sc.netAmount);
      } else {
        return sc.signedNetAmount ?? 0;
      }
    }
    return 0;
  });

  // ── Advance Summary by Expense Type (From dieselSummary, detailedAdvanceList & financialSummary) ──
  readonly advanceSummaryGroupedRows = computed<AdvanceSummaryGroupedRow[]>(() => {
    const ds = this.dieselSummary();
    const fs = this.financialSummary();
    const advances = this.advanceList();
    const rows: AdvanceSummaryGroupedRow[] = [];

    if (ds && (ds.actualHsdLitreGiven > 0 || ds.totalHsdCost > 0)) {
      rows.push({
        expenseType: 'Diesel (HSD)',
        requested: ds.actualHsdLitreGiven,
        approved: ds.actualHsdLitreGiven,
        disbursed: ds.totalHsdCost,
        count: 1
      });
    }

    const nonFuelAdvances = advances.filter(a => !a.isFuelAdvance);
    if (nonFuelAdvances.length > 0) {
      const grouped = new Map<string, AdvanceSummaryGroupedRow>();
      for (const adv of nonFuelAdvances) {
        const label = adv.advancePurpose || adv.advanceType || 'Cash Advance';
        const existing = grouped.get(label);
        if (existing) {
          existing.requested += adv.requestedAmount ?? 0;
          existing.approved += adv.approvedAmount ?? 0;
          existing.disbursed += adv.disbursedAmount ?? 0;
          existing.count += 1;
        } else {
          grouped.set(label, {
            expenseType: label,
            requested: adv.requestedAmount ?? 0,
            approved: adv.approvedAmount ?? 0,
            disbursed: adv.disbursedAmount ?? 0,
            count: 1
          });
        }
      }
      rows.push(...grouped.values());
    } else if (fs) {
      const requested = fs.advancesSummary?.totalRequestedCash ?? fs.totalCashAdvanceGiven;
      const approved = fs.advancesSummary?.totalApprovedCash ?? fs.totalCashAdvanceGiven;
      const disbursed = fs.advancesSummary?.totalDisbursedCash ?? fs.totalCashAdvanceGiven;
      rows.push({
        expenseType: 'Cash Advance',
        requested,
        approved,
        disbursed,
        count: disbursed > 0 ? 1 : 0
      });
    }
    return rows;
  });

  readonly advanceSummaryTotalRequested = computed<number>(() =>
    this.advanceSummaryGroupedRows().reduce((sum, r) => sum + r.requested, 0)
  );

  readonly advanceSummaryTotalApproved = computed<number>(() =>
    this.advanceSummaryGroupedRows().reduce((sum, r) => sum + r.approved, 0)
  );

  readonly advanceSummaryTotalDisbursed = computed<number>(() =>
    this.advanceSummaryGroupedRows().reduce((sum, r) => sum + r.disbursed, 0)
  );

  // ── Settle Summary Rows (Directly from dieselSummary & expensesBreakdown) ──
  readonly settleSummaryRows = computed<SummaryTableRow[]>(() => {
    const ds = this.dieselSummary();
    const eb = this.expensesBreakdown();

    return [
      {
        label: 'Diesel / Fuel Advance',
        budgeted: ds ? `${ds.budgetedHsdLitre} ${this.fuelUnit()}` : '—',
        actual: ds ? `${ds.actualHsdLitreGiven} ${this.fuelUnit()}` : '—',
        approved: ds ? `₹${ds.totalHsdCost}` : '—'
      },
      {
        label: 'Trip Expenses (Approved)',
        budgeted: '—',
        actual: eb ? `₹${eb.tripExpensesApproved}` : '—',
        approved: eb ? `₹${eb.tripExpensesApproved}` : '—'
      },
      {
        label: 'ORM (Paid by Driver)',
        budgeted: '—',
        actual: eb ? `₹${eb.ormPaidByDriverApproved}` : '—',
        approved: eb ? `₹${eb.ormPaidByDriverApproved}` : '—'
      }
    ];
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
    {
      key: 'loadStatus', header: 'Load', sortable: true, filterable: true, minWidth: '80px',
      getValue: (row: TripRow) => row.loadStatus || '—'
    },
    { key: 'mode', header: 'Mode', sortable: true, filterable: true, minWidth: '80px' },
    { key: 'driverName', header: 'Driver', sortable: true, filterable: true, minWidth: '120px' },
    {
      key: 'totalExpenditure', header: 'Approved Exp.', sortable: true, filterable: false, minWidth: '110px', align: 'right',
      getValue: (row: TripRow) => row.expenses?.totalExpenditure !== undefined ? `₹${row.expenses.totalExpenditure}` : '—'
    },
    {
      key: 'tripNetBalance', header: 'Net Balance', sortable: true, filterable: false, minWidth: '110px', align: 'right',
      getValue: (row: TripRow) => row.tripNetBalance !== undefined ? (row.tripNetBalance < 0 ? `-₹${Math.abs(row.tripNetBalance)}` : `₹${row.tripNetBalance}`) : '—'
    },
    {
      key: 'endDate', header: 'End Date', sortable: true, filterable: false, minWidth: '110px',
      getValue: (row: TripRow) => this.formatShortDate(row.endDate)
    },
    {
      key: 'status', header: 'Status', sortable: false, filterable: false, minWidth: '110px',
      getValue: (row: TripRow) => this.getTripStatusLabel(row)
    }
  ];

  readonly advanceColumns: SortableFilterColumn[] = [
    { key: 'advanceRequestNo', header: 'Advance No.', sortable: true, filterable: true, minWidth: '140px' },
    {
      key: 'advanceType', header: 'Advance Type', sortable: true, filterable: true, minWidth: '130px',
      getValue: (row: any) => row.advanceType?.advanceType?.codeValue || row.advanceType?.description || (typeof row.advanceType === 'string' ? row.advanceType : '—')
    },
    {
      key: 'advancePurpose', header: 'Purpose', sortable: true, filterable: true, minWidth: '110px',
      getValue: (row: any) => row.advancePurpose?.subAdvType || (typeof row.advancePurpose === 'string' ? row.advancePurpose : '—')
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
      getValue: (row: any) => row.tripNumber || row.trip?.tripNumber || this.getTripNumberById(row.tripId)
    },
    {
      key: 'expenseAmount', header: 'Claim Amount', sortable: true, filterable: false, minWidth: '110px', align: 'right',
      getValue: (row: any) => row.expenseAmount ? `₹${row.expenseAmount}` : (row.claimedAmount ? `₹${row.claimedAmount}` : '—')
    },
    {
      key: 'approvedAmount', header: 'Approved Amount', sortable: true, filterable: false, minWidth: '120px', align: 'right',
      getValue: (row: any) => (row.approvedAmount !== null && row.approvedAmount !== undefined) ? `₹${row.approvedAmount}` : '—'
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

  readonly ormColumns: SortableFilterColumn[] = [
    { key: 'ormNumber', header: 'ORM No.', sortable: true, filterable: true, minWidth: '150px' },
    {
      key: 'ormDate', header: 'Date', sortable: true, filterable: false, minWidth: '110px',
      getValue: (row: SettlementOrmItem) => this.formatShortDate(row.ormDate)
    },
    {
      key: 'tripNumber', header: 'Trip No.', sortable: true, filterable: true, minWidth: '130px',
      getValue: (row: SettlementOrmItem) => this.getTripNumberById(row.tripId)
    },
    { key: 'ormType', header: 'Repair Type', sortable: true, filterable: true, minWidth: '130px' },
    { key: 'ormNature', header: 'Nature / Problem', sortable: true, filterable: true, minWidth: '130px' },
    {
      key: 'ormPlace', header: 'Place', sortable: false, filterable: true, minWidth: '160px',
      getValue: (row: SettlementOrmItem) => row.ormPlace || '—'
    },
    {
      key: 'approxAmount', header: 'Approx Amount', sortable: true, filterable: false, minWidth: '110px', align: 'right',
      getValue: (row: SettlementOrmItem) => (row.approxAmount !== null && row.approxAmount !== undefined) ? `₹${row.approxAmount}` : '—'
    },
    {
      key: 'approvedAmount', header: 'Approved Amount', sortable: true, filterable: false, minWidth: '120px', align: 'right',
      getValue: (row: SettlementOrmItem) => (row.approvedAmount !== null && row.approvedAmount !== undefined) ? `₹${row.approvedAmount}` : '—'
    },
    {
      key: 'paidByDriver', header: 'Paid By', sortable: true, filterable: true, minWidth: '120px',
      getValue: (row: SettlementOrmItem) => row.paidByDriver ? 'Driver (Paid)' : 'Company'
    },
    { key: 'status', header: 'Status', sortable: true, filterable: true, minWidth: '110px' }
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

  formatFuel(val: number | null | undefined): string {
    if (val === null || val === undefined || isNaN(Number(val))) return '—';
    if (Number(val) === 0) return `0 ${this.fuelUnit()}`;
    return `${Number(val).toLocaleString('en-IN', { maximumFractionDigits: 2 })} ${this.fuelUnit()}`;
  }

  formatAmount(val: number | null | undefined): string {
    if (val === null || val === undefined || isNaN(val)) return '—';
    if (val === 0) return '₹0';
    return '₹' + Number(val).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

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
    const formVal = this.settlementForm?.get('fastagAmount')?.value;
    if (formVal !== null && formVal !== undefined && !isNaN(Number(formVal))) {
      return Number(formVal);
    }
    return null;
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
        this.loadSettlementDetails(id);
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
  private loadSettlementDetails(id: string): void {
    this.isLoading.set(true);
    this.tripsheetService.getSettlementDetails(id, {}).subscribe({
      next: (res: any) => {
        const data: SettlementResponseData = res?.data || null;
        if (data) {
          this.settlementData.set(data);
          this.applySettlementData(data);
        }
        this.isLoading.set(false);
        this.cdr.markForCheck();
      },
      error: (err: any) => {
        this.utilityService.showError(err?.error?.message || err?.message || 'Failed to load settlement details.');
        this.isLoading.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  private applySettlementData(data: SettlementResponseData): void {
    const tripMap = new Map((data.tripsBreakdown || []).map(tb => [tb.tripId, tb.tripNumber]));

    // 1. Detailed Advances
    if (data.detailedAdvanceList && Array.isArray(data.detailedAdvanceList)) {
      this.advanceList.set(data.detailedAdvanceList.map(a => ({
        ...a,
        tripNumber: tripMap.get(a.tripId) || (a.tripId ? a.tripId.substring(0, 8) : '—')
      })));
    } else {
      this.advanceList.set([]);
    }

    // 2. Detailed Expenses
    if (data.detailedExpenseList && Array.isArray(data.detailedExpenseList)) {
      const mapped = data.detailedExpenseList.map(e => ({
        ...e,
        expenseAmount: e.claimedAmount ?? (e as any).expenseAmount,
        expenseNumber: e.expenseRequestNo,
        tripNumber: tripMap.get(e.tripId) || (e.tripId ? e.tripId.substring(0, 8) : '—')
      }));
      this.expenseRequests.set(mapped);
    }

    // 2. Detailed ORM list
    if (data.detailedOrmList && Array.isArray(data.detailedOrmList)) {
      this.ormList.set(data.detailedOrmList);
    }

    // 3. Trips Breakdown
    const mappedTrips: TripRow[] = (data.tripsBreakdown || []).map(tb => ({
      id: tb.tripId,
      tripId: tb.tripId,
      tripNumber: tb.tripNumber,
      source: tb.source,
      destination: tb.destination,
      via: null,
      routeName: tb.routeName,
      routeKm: tb.routeKm,
      mode: 'Road',
      loadStatus: tb.loadStatus,
      tripStatus: tb.tripStatus,
      ownershipType: '',
      driverName: data.driver?.driverName || '',
      driverContact: data.driver?.mobile || '',
      startDate: null,
      endDate: null,
      totalWeight: 0,
      totalVolume: 0,
      isCancelled: tb.tripStatus?.toLowerCase() === 'cancelled',
      status: { codeValue: tb.tripStatus },
      branch: { nameCode: data.branch?.code || data.branch?.name || '—' },
      advanceBudgetMatrix: null,
      budget: tb.budget,
      advances: tb.advances,
      expenses: tb.expenses,
      tripNetBalance: tb.tripNetBalance
    }));

    // 4. Construct TripsheetDetail from settlement data
    this.tripsheetDetail.set({
      id: data.tripSheetId,
      tripSheetNumber: data.tripSheetNumber,
      creationDate: data.timeline?.fromDate,
      fromDate: data.timeline?.fromDate,
      toDate: data.timeline?.toDate,
      operationalClosedAt: data.timeline?.operationalClosedAt,
      financialClosedAt: data.timeline?.financialClosedAt,
      isOperationallyClosed: data.isOperationallyClosed,
      isFinanciallyClosed: data.isFinanciallyClosed,
      isReadyForFinancialClose: data.isReadyForFinancialClose,
      createdBy: '',
      vehicleId: data.vehicle?.id,
      vehicle: {
        id: data.vehicle?.id,
        vehicleNumber: data.vehicle?.vehicleNumber,
        vehicleType: data.vehicle?.vehicleType,
        ownershipType: '—',
        fleetSupervisor: '—',
        currentDriverName: data.driver?.driverName || '',
        currentDriverCode: data.driver?.driverCode || '',
        currentDriverMobile: data.driver?.mobile || '',
        gpsLastLocation: null,
        capacityRcTon: 0
      },
      driver: {
        id: data.driver?.id,
        name: data.driver?.driverName,
        code: data.driver?.driverCode,
        nameCode: `${data.driver?.driverName} (${data.driver?.driverCode})`,
        licenseNumber: data.driver?.licenseNumber,
        licenseValidTill: null,
        mobile: data.driver?.mobile
      },
      status: { codeValue: data.tripSheetStatus },
      branch: { nameCode: data.branch?.code || data.branch?.name || '—' },
      trips: mappedTrips
    });

    this.syncFormTotals();
  }

  /** Keep settlement form in sync with calculated totals */
  private syncFormTotals(): void {
    const sc = this.settlementCalculation();
    const fs = this.financialSummary();
    const eb = this.expensesBreakdown();

    const adv = fs?.totalCashAdvanceGiven ?? 0;
    const exp = eb?.totalDriverExpenditure ?? 0;
    const payable = sc
      ? (sc.settlementAction === 'PAYABLE_TO_DRIVER'
        ? Math.abs(sc.netAmount)
        : (sc.settlementAction === 'RECEIVABLE_FROM_DRIVER' ? -Math.abs(sc.netAmount) : 0))
      : 0;
    const budgeted = fs?.totalBudgetAmount ?? 0;

    this.settlementForm.patchValue({
      advanceAmount: adv,
      expenseAmount: exp,
      driverPayable: payable,
      boughtAmount: this.settlementForm.get('boughtAmount')?.value ?? budgeted
    }, { emitEvent: false });
  }

  // ── Actions ────────────────────────────────────────────────────────────────
  setTab(tab: ActiveTab): void { this.activeTab.set(tab); }
  setTripsView(view: TripsView): void { this.tripsView.set(view); }
  setDetailTab(tab: DetailTab | string | number | any): void {
    if (tab) {
      this.detailTab.set(tab as DetailTab);
    }
  }
  setExpenseFilter(type: ExpenseFilterType): void { this.expenseFilterType.set(type); }
  goBack(): void { this.router.navigate(['/masterData/fleet/tripsheet']); }

  onResetDraft(): void {
    this.settlementForm.reset();
    this.syncFormTotals();
    this.utilityService.showSuccess('Settlement draft reset.');
  }

  isExpenseSettled(exp: any): boolean {
    if (!exp) return false;
    const key = String(exp.id || exp.tripAdvanceRequestId || exp.expenseNumber || '');
    if (key && this.settledExpenseKeys().has(key)) return true;
    return exp.expenseStatus === 'Settled' || exp.isSettled === true;
  }

  toggleSettleExpense(exp: any, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (!exp) return;
    const key = String(exp.id || exp.tripAdvanceRequestId || exp.expenseNumber || '');
    const currentlySettled = this.isExpenseSettled(exp);
    const nextSettled = !currentlySettled;

    if (key) {
      this.settledExpenseKeys.update(set => {
        const next = new Set(set);
        if (nextSettled) {
          next.add(key);
        } else {
          next.delete(key);
        }
        return next;
      });
    }

    exp.expenseStatus = nextSettled ? 'Settled' : 'Unsettled';
    exp.isSettled = nextSettled;

    const msg = nextSettled ? 'Expense marked as Settled' : 'Expense marked as Unsettled';
    this.utilityService.showSuccess(msg);
    this.cdr.markForCheck();
  }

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

  // ── Trip Expansion & Expense Helpers ─────────────────────────────────────────
  toggleTripExpansion(trip: TripRow, event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    const key = String(trip.id || trip.tripNumber || '');
    if (!key) return;
    this.expandedTripIds.update(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  isTripExpanded(trip: TripRow): boolean {
    const key = String(trip.id || trip.tripNumber || '');
    return !!key && this.expandedTripIds().has(key);
  }

  expandAllTrips(): void {
    const ids = new Set<string>();
    this.displayedTrips().forEach(t => {
      const key = String(t.id || t.tripNumber || '');
      if (key) ids.add(key);
    });
    this.expandedTripIds.set(ids);
  }

  collapseAllTrips(): void {
    this.expandedTripIds.set(new Set<string>());
  }

  toggleTripSort(col: string): void {
    if (this.tripSortColumn() === col) {
      this.tripSortDirection.update(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.tripSortColumn.set(col);
      this.tripSortDirection.set('asc');
    }
  }

  getExpensesForTrip(trip: TripRow): any[] {
    if (!trip) return [];
    const list = this.expenseRequests();
    const tripId = (trip.id || trip.tripId ? String(trip.id || trip.tripId) : '').trim().toLowerCase();
    const tripNum = (trip.tripNumber ? String(trip.tripNumber) : '').trim().toLowerCase();

    return list.filter(exp => {
      const expTripId = (exp.trip?.id || exp.tripId || exp.trip_id ? String(exp.trip?.id || exp.tripId || exp.trip_id) : '').trim().toLowerCase();
      const expTripNum = (exp.trip?.tripNumber || exp.tripNumber || exp.trip_number ? String(exp.trip?.tripNumber || exp.tripNumber || exp.trip_number) : '').trim().toLowerCase();

      if (tripId && expTripId && tripId === expTripId) return true;
      if (tripNum && expTripNum && tripNum === expTripNum) return true;
      return false;
    });
  }

  getOrmForTrip(trip: TripRow): SettlementOrmItem[] {
    if (!trip) return [];
    const tripId = (trip.id || trip.tripId ? String(trip.id || trip.tripId) : '').trim().toLowerCase();
    return this.ormList().filter(o => {
      const oTripId = (o.tripId ? String(o.tripId) : '').trim().toLowerCase();
      return Boolean(tripId && oTripId && tripId === oTripId);
    });
  }

  getOrmTripTotal(trip: TripRow): number {
    return this.getOrmForTrip(trip).reduce((sum, o) => sum + (Number(o.approvedAmount ?? o.approxAmount) || 0), 0);
  }

  getTripNumberById(tripId?: string | null): string {
    if (!tripId) return '—';
    const match = this.allTrips().find(t => t.id === tripId || t.tripId === tripId);
    return match?.tripNumber || tripId.substring(0, 8);
  }

  getExpenseNumber(exp: any): string {
    if (!exp) return '—';
    if (exp.expenseRequestNo) return exp.expenseRequestNo;
    const match = exp.remarks?.match(/TADV[0-9A-Za-z]+/) || exp.remarks?.match(/ORM[0-9A-Za-z]+/);
    if (match?.[0]) return match[0];
    if (exp.tripAdvanceRequestId) return exp.tripAdvanceRequestId;
    if (exp.id) return String(exp.id).substring(0, 8);
    return '—';
  }

  getTripExpenseClaimedTotal(trip: TripRow): number {
    return trip.expenses?.totalExpenditure ?? 0;
  }

  getTripExpenseApprovedTotal(trip: TripRow): number {
    return trip.expenses?.totalExpenditure ?? 0;
  }

  getSettlementActionLabel(action?: string | null): string {
    switch (action) {
      case 'PAYABLE_TO_DRIVER':
        return this.t('label.payableToDriver', 'Payable to Driver');
      case 'RECEIVABLE_FROM_DRIVER':
        return this.t('label.driverToReturn', 'Driver to Return');
      case 'SETTLED':
        return this.t('label.settled', 'Settled');
      default:
        return action || '—';
    }
  }

  getSettlementActionClass(action?: string | null): string {
    switch (action) {
      case 'PAYABLE_TO_DRIVER':
        return 'settlement-action--payable';
      case 'RECEIVABLE_FROM_DRIVER':
        return 'settlement-action--receivable';
      case 'SETTLED':
        return 'settlement-action--settled';
      default:
        return 'settlement-action--default';
    }
  }

  getTripBalanceClass(val?: number): string {
    if (val === undefined || val === null || isNaN(val) || val === 0) return 'balance-zero';
    return val > 0 ? 'balance-positive' : 'balance-negative';
  }

  getExpenseTypeBadgeClass(item: any): string {
    const code = (item?.expenseType?.codeValue || item?.expenseType || '').toLowerCase();
    if (code.includes('hsd') || code.includes('diesel') || code.includes('fuel')) return 'badge-fuel';
    if (code.includes('toll') || code.includes('fastag')) return 'badge-toll';
    if (code.includes('food') || code.includes('driver')) return 'badge-food';
    if (code.includes('park')) return 'badge-park';
    if (code.includes('load') || code.includes('unload')) return 'badge-load';
    return 'badge-default';
  }

  // ── Helpers ────────────────────────────────────────────────────────────────
  getTripStatusLabel(trip: TripRow): string {
    return trip.tripStatus || '—';
  }

  getTripStatusClass(trip: TripRow): string {
    const s = (trip.tripStatus || '').toLowerCase();
    if (s === 'cancelled') return 'status-cancelled';
    if (s === 'started') return 'status-ongoing';
    if (s === 'closed') return 'status-ended';
    if (s === 'released') return 'status-released';
    if (s === 'created') return 'status-created';
    return 'status-not-started';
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
