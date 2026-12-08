import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { DropdownModule } from 'primeng/dropdown';
import { MultiSelectModule } from 'primeng/multiselect';
import { ChipsModule } from 'primeng/chips';
import { TextareaModule } from 'primeng/textarea';
import { TooltipModule } from 'primeng/tooltip';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';
import { OrderManagementService } from '../../../../order-management.service';
import { DEPS_Type, SerialOption } from '../../../deps.model';
import {
  buildDepsIncidentFormGroup,
  extractIncidentSerialNumbers
} from './deps-incident-form.helper';

export interface DepsIncidentCaseSummary {
  depsCaseNumber: string;
  caseStatus: string;
  cnNumber: string;
  bookingNo: string;
  customerName: string;
  consignorName: string;
  consigneeName: string;
  bookingBranchName: string;
  deliveryBranchName: string;
  totalPackages: number | null;
}

@Component({
  selector: 'app-deps-incident',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    InputTextModule,
    ButtonModule,
    DatePickerModule,
    InputNumberModule,
    DropdownModule,
    MultiSelectModule,
    ChipsModule,
    TextareaModule,
    TooltipModule,
    LazyDropdownComponent
  ],
  templateUrl: './deps-incident.component.html',
  styleUrl: './deps-incident.component.scss'
})
export class DepsIncidentComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly orderService = inject(OrderManagementService);
  private readonly utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  @Input() form: FormGroup | null = null;
  @Input() incidentId: string | null = null;
  @Input() incidentIndex: number = 0;
  @Input() availableSerials: SerialOption[] = [];
  @Input() isReadOnly: boolean = false;

  @Output() pkgQtyChange = new EventEmitter<number>();
  @Output() packageNumbersChange = new EventEmitter<void>();

  loading = false;
  hasError = false;
  caseSummary: DepsIncidentCaseSummary | null = null;
  private loadedForm: FormGroup | null = null;
  private loadedSerials: SerialOption[] = [];
  private activeRequestSub: Subscription | null = null;

  get activeForm(): FormGroup | null {
    return this.form || this.loadedForm;
  }

  get effectiveSerials(): SerialOption[] {
    return this.form ? this.availableSerials : this.loadedSerials;
  }

  get isExcess(): boolean {
    const t = this.activeForm?.get('depsType')?.value;
    return t === DEPS_Type.Excess || t === 'Excess';
  }

  readonly quickCodeEndpoint = QUICK_CODE_ENDPOINTS.GET_ALL;
  readonly depsReasonPayload = { filters: { codeType: 'DEPSReasonMaster' }, sortBy: 'codeValue', sortOrder: 'asc' };
  readonly incidentLocationPayload = { filters: { codeType: 'DepsIncidentLocation' }, sortBy: 'codeValue', sortOrder: 'asc' };
  readonly incidentEventPayload = { filters: { codeType: 'DepsIncidentEvent' }, sortBy: 'codeValue', sortOrder: 'asc' };

  readonly depsTypeOptions = [
    { label: this.t('label.damage', 'Damage'), value: DEPS_Type.Damage },
    { label: this.t('label.shortage', 'Shortage'), value: DEPS_Type.Shortage },
    { label: this.t('label.excess', 'Excess'), value: DEPS_Type.Excess },
    { label: this.t('label.pilferage', 'Pilferage'), value: DEPS_Type.Pilferage }
  ];

  readonly reportedByOptions = [
    { label: this.t('label.internal', 'Internal'), value: 'Internal' },
    { label: this.t('label.customer', 'Customer'), value: 'Customer' }
  ];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['incidentId'] && !this.form) {
      this.loadIncidentById(this.incidentId);
    } else if (changes['isReadOnly'] && this.loadedForm && !this.form) {
      if (this.isReadOnly) {
        this.loadedForm.disable({ emitEvent: false });
      } else {
        this.loadedForm.enable({ emitEvent: false });
      }
      this.cdr.markForCheck();
    }
  }

  private loadIncidentById(incidentId: string | null): void {
    this.activeRequestSub?.unsubscribe();
    this.loadedForm = null;
    this.caseSummary = null;
    this.loadedSerials = [];
    this.hasError = false;

    if (!incidentId) {
      this.loading = false;
      this.cdr.markForCheck();
      return;
    }

    this.loading = true;
    this.cdr.markForCheck();

    const payload = {
      page: 1,
      limit: 25,
      sortBy: 'createdAt',
      sortOrder: 'desc',
      filters: {
        incidents: {
          some: {
            id: incidentId
          }
        }
      },
      include: {
        incidents: true,
        bookingRequest: {
          select: {
            bookingNo: true
          }
        },
        cn: {
          select: {
            gcNumber: true
          }
        },
        depsCaseStatus: {
          select: {
            codeValue: true
          }
        },
        bookingBranch: {
          select: {
            nameCode: true
          }
        },
        deliveryBranch: {
          select: {
            nameCode: true
          }
        },
        customer: {
          select: {
            nameCode: true
          }
        },
        consignor: {
          select: {
            nameCode: true
          }
        },
        consignee: {
          select: {
            nameCode: true
          }
        }
      }
    };

    this.activeRequestSub = this.orderService
      .getDeps(payload)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response: any) => {
          this.loading = false;
          const rawCases = response?.data?.data ?? response?.data ?? [];
          const cases: any[] = Array.isArray(rawCases) ? rawCases : [];
          this.applyCaseResponse(cases, incidentId);
          this.cdr.markForCheck();
        },
        error: () => {
          this.loading = false;
          this.hasError = true;
          this.utilityService.showError(this.t('errorMessages.failedToLoadDetails', 'Failed to load DEPS details'));
          this.cdr.markForCheck();
        }
      });
  }

  private applyCaseResponse(cases: any[], incidentId: string): void {
    if (!cases.length) {
      return;
    }

    const matchedCase =
      cases.find((c) => Array.isArray(c?.incidents) && c.incidents.some((inc: any) => inc?.id === incidentId)) ||
      cases[0];

    const incidents: any[] = Array.isArray(matchedCase?.incidents) ? matchedCase.incidents : [];
    const matchedIncident = incidents.find((inc) => inc?.id === incidentId) || incidents[0];
    if (!matchedIncident) {
      return;
    }

    const totalCnPackages = Number(matchedCase?.cn?.totalPackages || matchedIncident?.cnInvoiceQty || 0);
    const caseStatus = matchedCase?.depsCaseStatus?.codeValue || 'Open';

    this.caseSummary = {
      depsCaseNumber: matchedCase?.depsCaseNumber || '',
      caseStatus,
      cnNumber: matchedCase?.cn?.gcNumber || '',
      bookingNo: matchedCase?.bookingRequest?.bookingNo || '',
      customerName: matchedCase?.customer?.nameCode || matchedCase?.customer?.name || '',
      consignorName: matchedCase?.consignor?.nameCode || matchedCase?.consignorName || '',
      consigneeName: matchedCase?.consignee?.nameCode || matchedCase?.consigneeName || '',
      bookingBranchName: matchedCase?.bookingBranch?.nameCode || matchedCase?.bookingBranch?.branchName || '',
      deliveryBranchName: matchedCase?.deliveryBranch?.nameCode || matchedCase?.deliveryBranch?.branchName || '',
      totalPackages: totalCnPackages > 0 ? totalCnPackages : null
    };

    this.loadedSerials = extractIncidentSerialNumbers(matchedCase?.cn?.shipmentDetails, [matchedIncident]);
    this.loadedForm = buildDepsIncidentFormGroup(this.fb, matchedIncident, {
      isReadOnly: this.isReadOnly,
      totalCnPackages,
      defaultStatus: caseStatus
    });

    if (this.isReadOnly) {
      this.loadedForm.disable({ emitEvent: false });
    }
  }

  onDepsTypeSelect(depsType: string): void {
    const targetForm = this.activeForm;
    if (!targetForm) return;
    const previousType = targetForm.get('depsType')?.value;
    targetForm.get('depsType')?.setValue(depsType);
    if ((previousType === DEPS_Type.Excess || depsType === DEPS_Type.Excess) && previousType !== depsType && !this.isReadOnly) {
      targetForm.get('packageNumbers')?.setValue([]);
      this.packageNumbersChange.emit();
    }
    this.cdr.markForCheck();
  }

  onDepsReasonSelect(opt: any): void {
    const targetForm = this.activeForm;
    if (!targetForm) return;
    if (opt) {
      targetForm.patchValue({
        depsReasonId: opt.id,
        depsReasonOption: opt
      });
    } else {
      targetForm.patchValue({
        depsReasonId: null,
        depsReasonOption: null
      });
    }
    this.cdr.markForCheck();
  }

  onIncidentLocationSelect(opt: any): void {
    const targetForm = this.activeForm;
    if (!targetForm) return;
    if (opt) {
      targetForm.patchValue({
        incidentLocation: opt.codeValue || opt.id,
        incidentLocationOption: opt
      });
    } else {
      targetForm.patchValue({
        incidentLocation: null,
        incidentLocationOption: null
      });
    }
    this.cdr.markForCheck();
  }

  onIncidentEventSelect(opt: any): void {
    const targetForm = this.activeForm;
    if (!targetForm) return;
    if (opt) {
      targetForm.patchValue({
        incidentEvent: opt.codeValue || opt.id,
        incidentEventOption: opt
      });
    } else {
      targetForm.patchValue({
        incidentEvent: null,
        incidentEventOption: null
      });
    }
    this.cdr.markForCheck();
  }

  onIncidentPkgQtyChange(qty: string | number | null | undefined): void {
    const targetForm = this.activeForm;
    if (!targetForm) return;
    const numQty = qty != null && qty !== '' ? Number(qty) : null;
    const pkgs = targetForm.get('packageNumbers')?.value || [];
    if (Array.isArray(pkgs) && numQty != null && pkgs.length > numQty && numQty >= 0) {
      targetForm.get('packageNumbers')?.setValue(pkgs.slice(0, numQty));
    }
    this.pkgQtyChange.emit(numQty ?? 0);
    this.cdr.markForCheck();
  }

  onPackageNumbersChange(): void {
    const targetForm = this.activeForm;
    if (!targetForm) return;
    const pkgs = targetForm.get('packageNumbers')?.value || [];
    if (Array.isArray(pkgs)) {
      targetForm.get('incidentPkgQty')?.setValue(pkgs.length > 0 ? pkgs.length : null);
    }
    this.packageNumbersChange.emit();
    this.cdr.markForCheck();
  }
}
