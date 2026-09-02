import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { OrderManagementService } from '../../order-management.service';
import { GN } from '@/apiEndPoint';

@Component({
  selector: 'app-deps-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    InputTextModule,
    ButtonModule,
    ConfirmDialogModule,
    LazyDropdownComponent
  ],
  templateUrl: './deps-form.component.html',
  styleUrl: './deps-form.component.scss'
})
export class DepsFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);
  private orderService = inject(OrderManagementService);
  private utilityService = inject(UtilityService);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  form!: FormGroup;
  editId: string | null = null;
  isReadOnly: boolean = false;
  returnUrl: string = '/order-management/deps';

  // Endpoint and Payload for CN dropdown (GN.GET_ALL)
  readonly cnEndpoint = GN.GET_ALL;
  readonly cnPayload = {
    sortBy: 'gcNumber',
    sortOrder: 'asc',
    filters: { gcStatus: { codeValue: 'Confirmed' } },
    select: {
      id: true,
      gcNumber: true,
      bookingId: true,
      bookingBranchId: true,
      deliveryBranchId: true,
      customerId: true,
      consignorId: true,
      consignorName: true,
      consigneeId: true,
      consigneeName: true,
      customerName: true,
      consignorCode: true,
      consigneeCode: true,
      customerCode: true,
      bookingBranch: { select: { branchName: true, nameCode: true } },
      deliveryBranch: { select: { branchName: true, nameCode: true } },
      customer: { select: { name: true, nameCode: true } },
      booking: { select: { bookingNo: true } }
    }
  };
  selectedCnData: any = null;

  ngOnInit(): void {
    const navState = window.history.state?.info || window.history.state;
    if (navState) {
      if (navState.returnUrl) {
        this.returnUrl = navState.returnUrl;
      }
      this.isReadOnly = !!navState.viewOnly;
      if (navState.initialValue) {
        this.editId = navState.initialValue.id || null;
      }
    }

    this.initForm();

    if (this.editId) {
      this.loadDepsDetail(this.editId);
    } else if (navState?.initialValue) {
      this.patchFormValues(navState.initialValue);
    }
  }

  private initForm(): void {
    this.form = this.fb.group({
      cnId: [{ value: null, disabled: this.isReadOnly }, Validators.required],
      bookingRequestId: [{ value: null, disabled: true }],
      bookingNo: [{ value: '', disabled: true }],
      bookingBranchId: [{ value: null, disabled: true }],
      bookingBranchName: [{ value: '', disabled: true }],
      deliveryBranchId: [{ value: null, disabled: true }],
      deliveryBranchName: [{ value: '', disabled: true }],
      customerId: [{ value: null, disabled: true }],
      customerName: [{ value: '', disabled: true }],
      consignorId: [{ value: null, disabled: true }],
      consignorName: [{ value: '', disabled: true }],
      consigneeId: [{ value: null, disabled: true }],
      consigneeName: [{ value: '', disabled: true }],
      remarks: [{ value: '', disabled: this.isReadOnly }]
    });
  }

  onCnSelect(option: any): void {
    this.selectedCnData = option;
    if (!option) {
      this.form.patchValue({
        bookingRequestId: null,
        bookingNo: '',
        bookingBranchId: null,
        bookingBranchName: '',
        deliveryBranchId: null,
        deliveryBranchName: '',
        customerId: null,
        customerName: '',
        consignorId: null,
        consignorName: '',
        consigneeId: null,
        consigneeName: ''
      });
      return;
    }

    this.form.patchValue({
      bookingRequestId: option.bookingId || option.bookingRequestId || null,
      bookingNo: option.booking?.bookingNo || '',
      bookingBranchId: option.bookingBranchId || null,
      bookingBranchName: option.bookingBranch?.nameCode || '',
      deliveryBranchId: option.deliveryBranchId || null,
      deliveryBranchName: option.deliveryBranch?.nameCode || '',
      customerId: option.customerId || null,
      customerName: option.customer?.nameCode || '',
      consignorId: option.consignorId || null,
      consignorName: option.consignorName || '',
      consigneeId: option.consigneeId || null,
      consigneeName: option.consigneeName || ''
    });
    this.cdr.markForCheck();
  }

  private loadDepsDetail(id: string): void {
    this.orderService.detailDeps(id, {
      include: {
        cn: { select: { id: true, gcNumber: true } },
        bookingRequest: { select: { bookingNo: true } },
        bookingBranch: { select: { branchName: true, nameCode: true } },
        deliveryBranch: { select: { branchName: true, nameCode: true } },
        customer: { select: { name: true, nameCode: true } },
        consignor: { select: { nameCode: true } },
        consignee: { select: { nameCode: true } }
      }
    }).subscribe({
      next: (res: any) => {
        const data = res?.data?.data || res?.data;
        if (data) {
          this.patchFormValues(data);
        }
      },
      error: () => {
        this.utilityService.showError(this.t('errorMessages.failedToLoadDetails', 'Failed to load DEPS details'));
      }
    });
  }

  private patchFormValues(data: any): void {
    if (!data) return;

    const gcNum = data.cn?.gcNumber || data.gcNumber || data.cnNumber;
    const cnIdValue = data.cnId || data.cn?.id || null;

    if (data.cn || cnIdValue) {
      this.selectedCnData = (data.cn && data.cn.gcNumber) ? data.cn : {
        id: cnIdValue,
        gcNumber: gcNum || cnIdValue
      };
    }

    this.form.patchValue({
      cnId: cnIdValue,
      bookingRequestId: data.bookingRequestId || data.bookingId || null,
      bookingNo: data.booking?.bookingNo || '',
      bookingBranchId: data.bookingBranchId || null,
      bookingBranchName: data.bookingBranch?.nameCode || '',
      deliveryBranchId: data.deliveryBranchId || null,
      deliveryBranchName: data.deliveryBranch?.nameCode || '',
      customerId: data.customerId || null,
      customerName: data.customer?.nameCode || '',
      consignorId: data.consignorId || null,
      consignorName: data.consignorName || '',
      consigneeId: data.consigneeId || null,
      consigneeName: data.consigneeName || '',
      remarks: data.remarks || ''
    });

    if (this.isReadOnly) {
      this.form.disable({ emitEvent: false });
    }
    this.cdr.markForCheck();
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.utilityService.showWarn(this.t('errorMessages.fillRequiredFields', 'Please fill all required fields'));
      return;
    }

    const rawValues = this.form.getRawValue();
    const payload = {
      cnId: rawValues.cnId,
      bookingRequestId: rawValues.bookingRequestId,
      bookingBranchId: rawValues.bookingBranchId,
      deliveryBranchId: rawValues.deliveryBranchId,
      customerId: rawValues.customerId,
      consignorId: rawValues.consignorId,
      consignorName: rawValues.consignorName,
      consigneeId: rawValues.consigneeId,
      consigneeName: rawValues.consigneeName,
      remarks: rawValues.remarks
    };

    if (this.editId) {
      this.orderService.updateDeps(this.editId, payload).subscribe({
        next: () => {
          this.utilityService.showSuccess(this.t('messages.updateSuccess', 'DEPS updated successfully'));
          this.goBack();
        },
        error: (err: any) => {
          this.utilityService.showError(err?.error?.message || this.t('errorMessages.updateFailed', 'Failed to update DEPS'));
        }
      });
    } else {
      this.orderService.addDeps(payload).subscribe({
        next: () => {
          this.utilityService.showSuccess(this.t('messages.addSuccess', 'DEPS created successfully'));
          this.goBack();
        },
        error: (err: any) => {
          this.utilityService.showError(err?.error?.message || this.t('errorMessages.addFailed', 'Failed to create DEPS'));
        }
      });
    }
  }

  onReset(): void {
    this.form.reset();
    this.selectedCnData = null;
    this.form.markAsPristine();
    this.form.markAsUntouched();
    this.cdr.markForCheck();
  }

  goBack(): void {
    this.router.navigate([this.returnUrl]);
  }
}
