import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { TranslationService } from '@/core/i18n/translation.service';
import { DEPARTMENT_ENDPOINTS, ITEM_ENDPOINTS, ITEM_GROUP_ENDPOINTS, ITEM_SUB_GROUP_ENDPOINTS, LOCATION_ENDPOINTS, QUICK_CODE_ENDPOINTS } from '@/apiEndPoint';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { UtilityService } from '@/layout/service/utility.service';
import { ProcurementService } from '../../procurement.service';

interface Option {
    id: string;
    nameCode?: string;
    codeValue?: string;
    itemCode?: string;
    uom?: string;
    preferredVendorId?: string;
    preferredVendor?: { id: string };
}
interface Detail {
    id?: string;
    itemSubGroupId: string | null;
    itemId: string | null;
    itemCode?: string | null;
    uom?: string | null;
    preferredVendorId?: string | null;
    qty: number | null;
    estimatedCost: number | null;
    totalEstimatedCost?: number | null;
    specifications?: string | null;
    justification?: string | null;
    remarks?: string | null;
    itemSubGroup?: Option;
    item?: Option;
}
interface Requisition {
    id?: string;
    prDate: string | Date | null;
    departmentId: string | null;
    needDate: string | Date | null;
    priorityId: string | null;
    requiredBranchId: string | null;
    remarks: string | null;
    itemGroupId: string | null;
    totalAmount?: number | null;
    prDetails?: Detail[];
    department?: Option;
    priority?: Option;
    requiredBranch?: Option;
    itemGroup?: Option;
}

@Component({
    selector: 'app-p-rform',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, ButtonModule, DatePickerModule, InputNumberModule, InputTextModule, TableModule, LazyDropdownComponent],
    templateUrl: './p-rform.component.html',
    styleUrl: './p-rform.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PRFormComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly router = inject(Router);
    private readonly service = inject(ProcurementService);
    private readonly utility = inject(UtilityService);
    readonly translationService = inject(TranslationService);
    readonly t = this.translationService.translate.bind(this.translationService);
    readonly endpoints = {
        department: DEPARTMENT_ENDPOINTS.GET_ALL,
        priority: QUICK_CODE_ENDPOINTS.GET_ALL,
        branch: LOCATION_ENDPOINTS.GET_ALL,
        itemGroup: ITEM_GROUP_ENDPOINTS.GET_ALL,
        itemSubGroup: ITEM_SUB_GROUP_ENDPOINTS.GET_ALL,
        item: ITEM_ENDPOINTS.GET_ALL
    };
    readonly payloads = {
        department: { sortBy: 'nameCode', sortOrder: 'asc', select: { id: true, nameCode: true } },
        priority: { filters: { codeType: 'Priority' }, sortBy: 'codeValue', sortOrder: 'asc', select: { id: true, codeValue: true } },
        branch: { sortBy: 'nameCode', sortOrder: 'asc', select: { id: true, nameCode: true } },
        itemGroup: { sortBy: 'nameCode', sortOrder: 'asc', select: { id: true, nameCode: true } }
    };
    readonly form = this.fb.group({
        prDate: [null as Date | null, Validators.required],
        departmentId: [null as string | null, Validators.required],
        needDate: [null as Date | null, Validators.required],
        priorityId: [null as string | null, Validators.required],
        requiredBranchId: [null as string | null, Validators.required],
        remarks: ['', Validators.required],
        itemGroupId: [null as string | null, Validators.required],
        totalAmount: [{ value: 0, disabled: true }],
        prDetails: this.fb.array<FormGroup>([])
    });
    isReadOnly = false;
    readonly minDate = new Date();
    requisitionId: string | null = null;
    private returnUrl = '/procurement/purchaserequisition';
    selected = { department: null as Option | null, priority: null as Option | null, branch: null as Option | null, itemGroup: null as Option | null };

    ngOnInit(): void {
        const info = (window.history.state?.info ?? {}) as { initialValue?: { id?: string }; returnUrl?: string; viewOnly?: boolean };
        this.requisitionId = info.initialValue?.id ?? null;
        this.returnUrl = info.returnUrl || this.returnUrl;
        this.isReadOnly = Boolean(info.viewOnly);
        this.form.controls.itemGroupId.valueChanges.subscribe(() => this.clearItemGroupDependencies());
        if (this.requisitionId) this.load(this.requisitionId);
        if (this.isReadOnly) this.form.disable({ emitEvent: false });
    }
    get details(): FormArray<FormGroup> {
        return this.form.controls.prDetails;
    }
    itemSubGroupPayload(): Record<string, unknown> {
        return { sortBy: 'nameCode', sortOrder: 'asc', select: { id: true, nameCode: true }, filters: { itemGroupId: this.form.controls.itemGroupId.value } };
    }
    itemPayload(row: FormGroup): Record<string, unknown> {
        return {
            sortBy: 'nameCode',
            sortOrder: 'asc',
            select: { id: true, nameCode: true, itemCode: true, uom: true, preferredVendorId: true, preferredVendor: { select: { id: true } } },
            filters: { itemSubGroupId: row.get('itemSubGroupId')?.value, goodsService: { codeValue: 'Goods' } }
        };
    }
    addDetail(detail?: Detail): void {
        const row = this.fb.group({
            id: [detail?.id ?? null],
            itemSubGroupId: [detail?.itemSubGroupId ?? null, Validators.required],
            itemId: [detail?.itemId ?? null, Validators.required],
            itemSubGroupOption: [{ value: detail?.itemSubGroup ?? null, disabled: true }],
            itemOption: [{ value: detail?.item ?? null, disabled: true }],
            itemCode: [{ value: detail?.itemCode ?? detail?.item?.itemCode ?? '', disabled: true }],
            uom: [{ value: detail?.uom ?? detail?.item?.uom ?? '', disabled: true }],
            preferredVendorId: [detail?.preferredVendorId ?? detail?.item?.preferredVendorId ?? null],
            qty: [detail?.qty ?? null, [Validators.required, Validators.min(1)]],
            estimatedCost: [detail?.estimatedCost ?? null, [Validators.required, Validators.min(1), Validators.pattern(/^\d+(\.\d{1,2})?$/)]],
            totalEstimatedCost: [{ value: detail?.totalEstimatedCost ?? 0, disabled: true }],
            specifications: [detail?.specifications ?? ''],
            justification: [detail?.justification ?? ''],
            remarks: [detail?.remarks ?? '']
        });
        row.get('itemSubGroupId')?.valueChanges.subscribe(() => row.patchValue({ itemId: null, itemOption: null, itemCode: '', uom: '', preferredVendorId: null }, { emitEvent: false }));
        row.get('qty')?.valueChanges.subscribe(() => this.calculate(row));
        row.get('estimatedCost')?.valueChanges.subscribe(() => this.calculate(row));
        this.details.push(row);
        this.calculate(row);
        if (this.isReadOnly) row.disable({ emitEvent: false });
    }
    removeDetail(index: number): void {
        this.details.removeAt(index);
        this.calculateTotal();
    }
    onItemSelected(row: FormGroup, item: Option | null): void {
        row.patchValue({ itemOption: item, itemCode: item?.itemCode ?? '', uom: item?.uom ?? '', preferredVendorId: item?.preferredVendorId ?? item?.preferredVendor?.id ?? null });
    }
    submit(isSubmit = false): void {
        if (this.isReadOnly) return;
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.utility.showWarn(this.t('errorMessages.formInvalid'));
            return;
        }

        const payload = this.payload();
        const requestPayload = isSubmit ? { ...payload, submit: true } : payload;
        const request = this.requisitionId
            ? this.service.updatePurchaseRequisition(this.requisitionId, { ...requestPayload, submit: false })
            : this.service.addPurchaseRequisition(requestPayload);

        request.subscribe({
            next: (res: any) => {
                this.utility.showSuccess(res?.message);
                this.cancel();
            },
            error: (err: any) => this.utility.showError(err?.error?.message)
        });
    }
    cancel(): void {
        this.router.navigateByUrl(this.returnUrl);
    }
    private load(id: string): void {
        this.service
            .detailPurchaseRequisition(id, {
                include: {
                    department: { select: { id: true, nameCode: true } },
                    priority: { select: { id: true, codeValue: true } },
                    requiredBranch: { select: { id: true, nameCode: true } },
                    itemGroup: { select: { id: true, nameCode: true } },
                    prDetails: {
                        include: {
                            itemSubGroup: { select: { id: true, nameCode: true } },
                            item: { select: { id: true, nameCode: true, itemCode: true, uom: true, preferredVendorId: true } }
                        }
                    }
                }
            })
            .subscribe({ next: (response) => this.patch(this.responseData(response)), error: () => this.utility.showError(this.t('errorMessages.formInvalid')) });
    }
    private patch(data: Requisition): void {
        this.selected = { department: data.department ?? null, priority: data.priority ?? null, branch: data.requiredBranch ?? null, itemGroup: data.itemGroup ?? null };
        this.form.patchValue(
            {
                prDate: this.date(data.prDate),
                departmentId: data.departmentId,
                needDate: this.date(data.needDate),
                priorityId: data.priorityId,
                requiredBranchId: data.requiredBranchId,
                remarks: data.remarks,
                itemGroupId: data.itemGroupId,
                totalAmount: data.totalAmount ?? 0
            },
            { emitEvent: false }
        );
        this.details.clear();
        (data.prDetails ?? []).forEach((detail) => this.addDetail(detail));
        this.calculateTotal();
    }
    private clearItemGroupDependencies(): void {
        this.details.controls.forEach((row) => row.patchValue({ itemSubGroupId: null, itemSubGroupOption: null, itemId: null, itemOption: null, itemCode: '', uom: '', preferredVendorId: null }, { emitEvent: false }));
    }
    private calculate(row: FormGroup): void {
        row.get('totalEstimatedCost')?.setValue((Number(row.get('qty')?.value) || 0) * (Number(row.get('estimatedCost')?.value) || 0), { emitEvent: false });
        this.calculateTotal();
    }
    private calculateTotal(): void {
        this.form.controls.totalAmount.setValue(
            this.details.controls.reduce((total, row) => total + (Number(row.get('totalEstimatedCost')?.value) || 0), 0),
            { emitEvent: false }
        );
    }
    private payload(): Omit<Requisition, 'id'> {
        const value = this.form.getRawValue();
        return {
            prDate: value.prDate,
            departmentId: value.departmentId,
            needDate: value.needDate,
            priorityId: value.priorityId,
            requiredBranchId: value.requiredBranchId,
            remarks: value.remarks,
            itemGroupId: value.itemGroupId,
            totalAmount: value.totalAmount,
            prDetails: value.prDetails.map((detail): Detail => ({
                id: detail['id'] ?? undefined,
                itemSubGroupId: detail['itemSubGroupId'],
                itemId: detail['itemId'],
                itemCode: detail['itemCode'],
                uom: detail['uom'],
                preferredVendorId: detail['preferredVendorId'],
                qty: detail['qty'],
                estimatedCost: detail['estimatedCost'],
                totalEstimatedCost: Number(detail['totalEstimatedCost']) || 0,
                specifications: detail['specifications'],
                justification: detail['justification'],
                remarks: detail['remarks']
            }))
        };
    }
    private responseData(response: unknown): Requisition {
        const result = response as { data?: { data?: Requisition } | Requisition };
        const data = result.data;
        return (data && typeof data === 'object' && 'data' in data ? data.data : data) as Requisition;
    }
    private date(value: string | Date | null): Date | null {
        return value ? new Date(value) : null;
    }
}
