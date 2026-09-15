import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, Input, OnChanges, OnInit, SimpleChanges } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { DatePickerModule } from 'primeng/datepicker';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { TableModule } from 'primeng/table';
import { TranslationService } from '@/core/i18n/translation.service';
import { DEPARTMENT_ENDPOINTS, ITEM_ENDPOINTS, ITEM_GROUP_ENDPOINTS, ITEM_SUB_GROUP_ENDPOINTS, STORE_ENDPOINTS, VEHICLE_ENDPOINTS } from '@/apiEndPoint';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { UtilityService } from '@/layout/service/utility.service';
import { ProcurementService } from '../../procurement.service';
import { SessionContextService } from '@/core/session/session-context.service';

interface Option {
    id: string;
    nameCode?: string;
    storeName?: string;
    vehicleNumber?: string;
    itemCode?: string;
    itemName?: string;
    itemGroupName?: string;
    itemSubGroupName?: string;
    uom?: string;
    label?: string;
}

interface Detail {
    id?: string;
    itemGroupId: string | null;
    itemGroup?: Option;
    itemSubGroupId: string | null;
    itemSubGroup?: Option;
    itemId: string | null;
    item?: Option;
    itemDescription?: string | null;
    requestedQty: number | null;
    uom?: string | null;
    remarks?: string | null;
    needDate: string | Date | null;
}

interface MaterialRequest {
    id?: string;
    mrDate: string | Date | null;
    departmentId: string | null;
    storeId: string | null;
    vehicleId?: string | null;
    remarks: string | null;
    materialRequestDetails?: Detail[];
    department?: Option;
    store?: Option;
    vehicle?: Option;
}

@Component({
    selector: 'app-material-request-form',
    standalone: true,
    imports: [
        CommonModule,
        ReactiveFormsModule,
        ButtonModule,
        DatePickerModule,
        InputNumberModule,
        InputTextModule,
        TextareaModule,
        TableModule,
        LazyDropdownComponent,
        SortableFilterTableComponent
    ],
    templateUrl: './material-request-form.component.html',
    styleUrl: './material-request-form.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class MaterialRequestFormComponent implements OnInit, OnChanges {
    private readonly fb = inject(FormBuilder);
    private readonly router = inject(Router);
    private readonly service = inject(ProcurementService);
    private readonly utility = inject(UtilityService);
    private readonly sessionContext = inject(SessionContextService);
    private readonly cdr = inject(ChangeDetectorRef);
    readonly translationService = inject(TranslationService);
    readonly t = this.translationService.translate.bind(this.translationService);

    readonly endpoints = {
        department: DEPARTMENT_ENDPOINTS.GET_ALL,
        store: STORE_ENDPOINTS.GET_ALL,
        vehicle: VEHICLE_ENDPOINTS.GET_ALL,
        itemGroup: ITEM_GROUP_ENDPOINTS.GET_ALL,
        itemSubGroup: ITEM_SUB_GROUP_ENDPOINTS.GET_ALL,
        item: ITEM_ENDPOINTS.GET_ALL
    };

    readonly payloads = {
        department: { sortBy: 'nameCode', sortOrder: 'asc', select: { id: true, nameCode: true } },
        store: { sortBy: 'storeName', sortOrder: 'asc', select: { id: true, storeName: true }, filters: { locationId: this.sessionContext.branchId() } },
        vehicle: { sortBy: 'vehicleNumber', sortOrder: 'asc', select: { id: true, vehicleNumber: true } },
        itemGroup: { sortBy: 'nameCode', sortOrder: 'asc', select: { id: true, nameCode: true } }
    };

    readonly form = this.fb.group({
        mrDate: [null as Date | null, Validators.required],
        departmentId: [null as string | null, Validators.required],
        storeId: [null as string | null, Validators.required],
        vehicleId: [null as string | null],
        remarks: [''],
        materialRequestDetails: this.fb.array<FormGroup>([])
    });

    readonly detailForm = this.fb.group({
        id: [null as string | null],
        itemGroupId: [null as string | null, Validators.required],
        itemGroupOption: [null as Option | null],
        itemSubGroupId: [null as string | null, Validators.required],
        itemSubGroupOption: [null as Option | null],
        itemId: [null as string | null, Validators.required],
        itemOption: [null as Option | null],
        itemDescription: [''],
        requestedQty: [null as number | null, [Validators.required, Validators.min(1)]],
        uom: [''],
        needDate: [null as Date | null, Validators.required],
        remarks: ['']
    });

    // ── Inputs / Outputs ──────────────────────────────────────────────
    @Input() editId: string | null = null;
    @Input() materialRequestId: string | null = null;
    @Input() viewOnly = false;
    @Input() isReadOnly = false;
    @Input() showActions = true;
    @Input() showSubmitButton = true;
    @Input() isModal = false;

    showDetailForm = false;
    readonly minDate = new Date();
    requestId: string | null = null;
    editingDetailIndex: number | null = null;
    private returnUrl = '/procurement/material-request';

    selected = {
        department: null as Option | null,
        store: null as Option | null,
        vehicle: null as Option | null
    };

    tableData: any[] = [];
    tableColumns: SortableFilterColumn[] = [];

    ngOnInit(): void {
        this.tableColumns = [
            {
                key: 'itemGroupId',
                header: this.t('label.itemGroup', 'Item Group'),
                getValue: (row: any) => {
                    const opt = row?.get ? row.get('itemGroupOption')?.value : row?.itemGroupOption;
                    const id = row?.get ? row.get('itemGroupId')?.value : row?.itemGroupId;
                    return opt?.nameCode || opt?.label || opt?.itemGroupName || id || '';
                }
            },
            {
                key: 'itemSubGroupId',
                header: this.t('label.itemSubGroup', 'Item Sub Group'),
                getValue: (row: any) => {
                    const opt = row?.get ? row.get('itemSubGroupOption')?.value : row?.itemSubGroupOption;
                    const id = row?.get ? row.get('itemSubGroupId')?.value : row?.itemSubGroupId;
                    return opt?.nameCode || opt?.label || opt?.itemSubGroupName || id || '';
                }
            },
            {
                key: 'itemId',
                header: this.t('label.item', 'Item'),
                getValue: (row: any) => {
                    const opt = row?.get ? row.get('itemOption')?.value : row?.itemOption;
                    const id = row?.get ? row.get('itemId')?.value : row?.itemId;
                    return opt?.nameCode || opt?.itemName || opt?.itemCode || opt?.label || id || '';
                }
            },
            {
                key: 'itemDescription',
                header: this.t('label.itemDescription', 'Item Description'),
                getValue: (row: any) => {
                    const desc = row?.get ? row.get('itemDescription')?.value : row?.itemDescription;
                    return desc || '';
                }
            },
            {
                key: 'requestedQty',
                header: this.t('label.quantity', 'Quantity'),
                getValue: (row: any) => {
                    const qty = row?.get ? row.get('requestedQty')?.value : row?.requestedQty;
                    return qty !== null && qty !== undefined ? String(qty) : '';
                }
            },
            {
                key: 'uom',
                header: this.t('label.uom', 'UOM'),
                getValue: (row: any) => {
                    const uom = row?.get ? row.get('uom')?.value : row?.uom;
                    return typeof uom === 'string' ? uom : (uom?.codeValue || uom?.nameCode || '');
                }
            },
            {
                key: 'needDate',
                header: this.t('label.needDate', 'Need Date'),
                getValue: (row: any) => {
                    const date = row?.get ? row.get('needDate')?.value : row?.needDate;
                    if (!date) return '';
                    const d = new Date(date);
                    return isNaN(d.getTime()) ? String(date) : d.toLocaleDateString();
                }
            },
            {
                key: 'remarks',
                header: this.t('label.remarks', 'Remarks'),
                getValue: (row: any) => {
                    const rem = row?.get ? row.get('remarks')?.value : row?.remarks;
                    return rem || '';
                }
            }
        ];

        const info = (window.history.state?.info ?? {}) as { initialValue?: any; returnUrl?: string; viewOnly?: boolean; options?: { showSubmitButton?: boolean } };
        this.requestId = this.editId || this.materialRequestId || info.initialValue?.id || null;
        this.returnUrl = info.returnUrl || this.returnUrl;
        this.isReadOnly = this.isReadOnly || this.viewOnly || Boolean(info.viewOnly);
        if (info.options?.showSubmitButton !== undefined) {
            this.showSubmitButton = Boolean(info.options.showSubmitButton);
        }

        this.detailForm.get('itemGroupId')?.valueChanges.subscribe((val) => {
            if (!val) {
                this.detailForm.patchValue({
                    itemGroupOption: null,
                    itemSubGroupId: null,
                    itemSubGroupOption: null,
                    itemId: null,
                    itemOption: null,
                    itemDescription: '',
                    uom: ''
                }, { emitEvent: false });
            }
        });

        this.detailForm.get('itemSubGroupId')?.valueChanges.subscribe((val) => {
            if (!val) {
                this.detailForm.patchValue({ itemId: null, itemOption: null, itemDescription: '', uom: '' }, { emitEvent: false });
            }
        });

        if (!this.editId && !this.materialRequestId && info.initialValue && Object.keys(info.initialValue).length > 1) {
            this.patch(info.initialValue);
        }

        if (this.requestId) {
            this.load(this.requestId);
        }

        if (this.isReadOnly) {
            this.form.disable({ emitEvent: false });
        }

        this.syncTableData();
    }

    ngOnChanges(changes: SimpleChanges): void {
        const idChanged = changes['editId'] || changes['materialRequestId'];
        if (idChanged && !idChanged.firstChange) {
            const newId = this.editId || this.materialRequestId;
            if (newId && newId !== this.requestId) {
                this.requestId = newId;
                this.load(newId);
            }
        }
        if (changes['viewOnly'] || changes['isReadOnly']) {
            this.isReadOnly = this.isReadOnly || this.viewOnly;
            if (this.isReadOnly) {
                this.form.disable({ emitEvent: false });
            }
            this.cdr.markForCheck();
        }
    }

    syncTableData(): void {
        this.tableData = [...this.details.controls];
        this.cdr.markForCheck();
    }

    get details(): FormArray<FormGroup> {
        return this.form.controls.materialRequestDetails;
    }

    itemSubGroupPayload(): Record<string, unknown> {
        return {
            sortBy: 'nameCode',
            sortOrder: 'asc',
            select: { id: true, nameCode: true },
            filters: { itemGroupId: this.detailForm.get('itemGroupId')?.value }
        };
    }

    itemPayload(row: FormGroup): Record<string, unknown> {
        return {
            sortBy: 'nameCode',
            sortOrder: 'asc',
            select: { id: true, nameCode: true, itemCode: true, uom: true, itemDescription: true },
            filters: { itemSubGroupId: row.get('itemSubGroupId')?.value, goodsService: { codeValue: 'Goods' } }
        };
    }

    addDetail(detail?: Detail): void {
        const row = this.createDetailRow(detail);
        this.details.push(row);
        if (this.isReadOnly) row.disable({ emitEvent: false });
        this.syncTableData();
    }

    private createDetailRow(detail?: Detail): FormGroup {
        const row = this.fb.group({
            id: [detail?.id ?? null],
            itemGroupId: [detail?.itemGroupId ?? null, Validators.required],
            itemGroupOption: [detail?.itemGroup ?? null],
            itemSubGroupId: [detail?.itemSubGroupId ?? null, Validators.required],
            itemSubGroupOption: [detail?.itemSubGroup ?? null],
            itemId: [detail?.itemId ?? null, Validators.required],
            itemOption: [detail?.item ?? null],
            itemDescription: [detail?.itemDescription ?? detail?.item?.nameCode ?? ''],
            uom: [detail?.uom ?? detail?.item?.uom ?? ''],
            requestedQty: [detail?.requestedQty ?? null, [Validators.required, Validators.min(1)]],
            needDate: [this.date(detail?.needDate) ?? null, Validators.required],
            remarks: [detail?.remarks ?? '']
        });

        row.get('itemGroupId')?.valueChanges.subscribe((val) => {
            if (!val) {
                row.patchValue({
                    itemGroupOption: null,
                    itemSubGroupId: null,
                    itemSubGroupOption: null,
                    itemId: null,
                    itemOption: null,
                    itemDescription: '',
                    uom: ''
                }, { emitEvent: false });
            }
        });

        row.get('itemSubGroupId')?.valueChanges.subscribe((val) => {
            if (!val) {
                row.patchValue({ itemId: null, itemOption: null, itemDescription: '', uom: '' }, { emitEvent: false });
            }
        });

        return row;
    }

    removeDetail(index: number): void {
        if (this.editingDetailIndex === index) {
            this.cancelDetailEdit();
        } else if (this.editingDetailIndex !== null && this.editingDetailIndex > index) {
            this.editingDetailIndex--;
        }
        this.details.removeAt(index);
        this.syncTableData();
    }

    onDetailItemGroupSelected(itemGroup: Option | null): void {
        this.detailForm.patchValue({
            itemGroupOption: itemGroup,
            itemSubGroupId: null,
            itemSubGroupOption: null,
            itemId: null,
            itemOption: null,
            itemDescription: '',
            uom: ''
        }, { emitEvent: false });
        this.cdr.markForCheck();
    }

    onDetailItemSubGroupSelected(itemSubGroup: Option | null): void {
        this.detailForm.patchValue({
            itemSubGroupOption: itemSubGroup,
            itemId: null,
            itemOption: null,
            itemDescription: '',
            uom: ''
        }, { emitEvent: false });
        this.cdr.markForCheck();
    }

    onDetailItemSelected(item: any | null): void {
        this.detailForm.patchValue({
            itemOption: item,
            itemDescription: item?.itemDescription ?? item?.itemCode ?? item?.nameCode ?? '',
            uom: item?.uom ?? ''
        }, { emitEvent: false });
        this.cdr.markForCheck();
    }

    startDetailEdit(index: number): void {
        const row = this.details.at(index);
        if (!row) return;
        this.editingDetailIndex = index;
        this.showDetailForm = true;
        const value = row.getRawValue();
        this.detailForm.patchValue({
            id: value.id,
            itemGroupId: value.itemGroupId,
            itemGroupOption: value.itemGroupOption ?? null,
            itemSubGroupId: value.itemSubGroupId,
            itemSubGroupOption: value.itemSubGroupOption ?? null,
            itemId: value.itemId,
            itemOption: value.itemOption ?? null,
            itemDescription: value.itemDescription ?? '',
            uom: value.uom ?? '',
            requestedQty: value.requestedQty,
            needDate: value.needDate ? new Date(value.needDate) : null,
            remarks: value.remarks ?? ''
        }, { emitEvent: false });
        this.cdr.markForCheck();
    }

    toggleDetailForm(): void {
        if (this.isReadOnly) return;
        if (this.showDetailForm) {
            this.cancelDetailEdit();
            return;
        }
        this.showDetailForm = true;
    }

    resetDetailForm(): void {
        this.cancelDetailEdit();
        this.form.reset(
            {
                mrDate: null,
                departmentId: null,
                storeId: null,
                vehicleId: null,
                remarks: ''
            },
            { emitEvent: false }
        );
        this.selected = { department: null, store: null, vehicle: null };
        this.details.clear();
        this.syncTableData();
    }

    saveDetail(): void {
        if (this.detailForm.invalid) {
            this.detailForm.markAllAsTouched();
            const invalidFields: string[] = [];
            if (this.detailForm.controls.itemGroupId.invalid) invalidFields.push(this.t('label.itemGroup', 'Item Group'));
            if (this.detailForm.controls.itemSubGroupId.invalid) invalidFields.push(this.t('label.itemSubGroup', 'Item Sub Group'));
            if (this.detailForm.controls.itemId.invalid) invalidFields.push(this.t('label.item', 'Item'));
            if (this.detailForm.controls.requestedQty.invalid) invalidFields.push(this.t('label.quantity', 'Quantity'));
            if (this.detailForm.controls.needDate.invalid) invalidFields.push(this.t('label.needDate', 'Need Date'));
            const fieldMsg = invalidFields.length > 0 ? ` (${invalidFields.join(', ')})` : '';
            this.utility.showWarn(`${this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.')}${fieldMsg}`);
            return;
        }

        const value = this.detailForm.getRawValue();
        const row = this.createDetailRow({
            id: value.id ?? undefined,
            itemGroupId: value.itemGroupId,
            itemGroup: value.itemGroupOption ?? undefined,
            itemSubGroupId: value.itemSubGroupId,
            itemSubGroup: value.itemSubGroupOption ?? undefined,
            itemId: value.itemId,
            item: value.itemOption ?? undefined,
            itemDescription: value.itemDescription,
            uom: value.uom,
            requestedQty: value.requestedQty,
            needDate: value.needDate,
            remarks: value.remarks
        });

        if (this.editingDetailIndex !== null) {
            this.details.setControl(this.editingDetailIndex, row);
        } else {
            this.details.push(row);
        }

        this.form.controls.materialRequestDetails.setErrors(null);
        this.syncTableData();
        this.cancelDetailEdit();
    }

    cancelDetailEdit(): void {
        this.editingDetailIndex = null;
        this.showDetailForm = false;
        this.detailForm.reset({
            id: null,
            itemGroupId: null,
            itemGroupOption: null,
            itemSubGroupId: null,
            itemSubGroupOption: null,
            itemId: null,
            itemOption: null,
            itemDescription: '',
            uom: '',
            requestedQty: null,
            needDate: null,
            remarks: ''
        }, { emitEvent: false });
        this.cdr.markForCheck();
    }

    submit(isSubmit: boolean = false): void {
        if (this.isReadOnly) return;

        // 1. Validate required form header fields and collect their labels
        const invalidFieldLabels: string[] = [];
        if (this.form.controls.mrDate.invalid) {
            invalidFieldLabels.push(this.t('label.mrDate', 'MR Date'));
            this.form.controls.mrDate.markAsTouched();
        }
        if (this.form.controls.departmentId.invalid) {
            invalidFieldLabels.push(this.t('label.department', 'Department'));
            this.form.controls.departmentId.markAsTouched();
        }
        if (this.form.controls.storeId.invalid) {
            invalidFieldLabels.push(this.t('label.store', 'Store'));
            this.form.controls.storeId.markAsTouched();
        }

        if (invalidFieldLabels.length > 0) {
            this.form.markAllAsTouched();
            this.utility.showWarn(
                `${this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.')} (${invalidFieldLabels.join(', ')})`
            );
            this.cdr.markForCheck();
            return;
        }

        // 2. Validate details array has at least one row
        if (this.details.length === 0) {
            if (this.showDetailForm && (this.detailForm.get('itemId')?.value || this.detailForm.get('requestedQty')?.value)) {
                this.utility.showWarn(
                    this.t('errorMessages.addDetailItemFirst', 'Please click "Add" to add the item details to the list before saving.')
                );
            } else {
                this.utility.showWarn(
                    this.t('errorMessages.atLeastOneItemDetailRequired', 'At least one item detail is required in Material Request Details.')
                );
            }
            this.cdr.markForCheck();
            return;
        }

        // 3. Validate existing detail rows
        let hasInvalidDetailRow = false;
        const invalidDetailRowErrors: string[] = [];
        this.details.controls.forEach((row, idx) => {
            if (row.invalid) {
                hasInvalidDetailRow = true;
                row.markAllAsTouched();
                const rowFields: string[] = [];
                if (row.get('itemGroupId')?.invalid) rowFields.push(this.t('label.itemGroup', 'Item Group'));
                if (row.get('itemSubGroupId')?.invalid) rowFields.push(this.t('label.itemSubGroup', 'Item Sub Group'));
                if (row.get('itemId')?.invalid) rowFields.push(this.t('label.item', 'Item'));
                if (row.get('requestedQty')?.invalid) rowFields.push(this.t('label.quantity', 'Quantity'));
                if (row.get('needDate')?.invalid) rowFields.push(this.t('label.needDate', 'Need Date'));
                invalidDetailRowErrors.push(`Row ${idx + 1} (${rowFields.join(', ')})`);
            }
        });
        if (hasInvalidDetailRow) {
            this.utility.showWarn(
                `${this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.')}: ${invalidDetailRowErrors.join('; ')}`
            );
            this.cdr.markForCheck();
            return;
        }

        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.utility.showWarn(this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.'));
            this.cdr.markForCheck();
            return;
        }

        const payload = this.payload(isSubmit);

        if (this.requestId) {
            this.service.updateMaterialRequest(this.requestId, payload).subscribe({
                next: (res: any) => {
                    this.utility.showSuccess(
                        res?.message || (isSubmit
                            ? this.t('common.materialRequestSubmitted', 'Material Request Form Submitted Successfully.')
                            : this.t('common.materialRequestUpdated', 'Material Request Form Updated Successfully.'))
                    );
                    this.cancel();
                },
                error: (err: any) => {
                    const errorMsg = this.extractErrorMessage(err);
                    this.utility.showError(errorMsg);
                    this.cdr.markForCheck();
                }
            });
        } else {
            this.service.addMaterialRequest(payload).subscribe({
                next: (res: any) => {
                    this.utility.showSuccess(
                        res?.message || (isSubmit
                            ? this.t('common.materialRequestSubmitted', 'Material Request Form Submitted Successfully.')
                            : this.t('common.materialRequestSaved', 'Material Request Form Saved Successfully.'))
                    );
                    this.cancel();
                },
                error: (err: any) => {
                    const errorMsg = this.extractErrorMessage(err);
                    this.utility.showError(errorMsg);
                    this.cdr.markForCheck();
                }
            });
        }
    }

    private getFieldLabel(prop: string): string {
        const key = prop.toLowerCase();
        if (key.includes('mrdate') || key.includes('date')) return this.t('label.mrDate', 'MR Date');
        if (key.includes('dept') || key.includes('department')) return this.t('label.department', 'Department');
        if (key.includes('store')) return this.t('label.store', 'Store');
        if (key.includes('vehicle')) return this.t('label.vehicle', 'Vehicle');
        if (key.includes('subgroup')) return this.t('label.itemSubGroup', 'Item Sub Group');
        if (key.includes('group')) return this.t('label.itemGroup', 'Item Group');
        if (key.includes('item')) return this.t('label.item', 'Item');
        if (key.includes('qty') || key.includes('quantity')) return this.t('label.quantity', 'Quantity');
        if (key.includes('needdate')) return this.t('label.needDate', 'Need Date');
        if (key.includes('remarks')) return this.t('label.remarks', 'Remarks');
        if (key.includes('detail')) return this.t('label.materialRequestDetails', 'Material Request Details');
        return prop;
    }

    private extractErrorMessage(err: any): string {
        if (!err) {
            return this.requestId
                ? this.t('errorMessages.mrUpdateError', 'Error updating material request.')
                : this.t('errorMessages.mrSaveError', 'Error saving material request.');
        }

        if (typeof err === 'string') {
            return this.sanitizeErrorMessage(err);
        }

        const errorBody = err.error ?? err;

        if (typeof errorBody === 'string') {
            try {
                const parsed = JSON.parse(errorBody);
                return this.extractErrorMessage({ error: parsed });
            } catch {
                return this.sanitizeErrorMessage(errorBody);
            }
        }

        const messages: string[] = [];

        // 1. If errors is an array: e.g. [{ field, message }] or ['message']
        if (Array.isArray(errorBody?.errors) && errorBody.errors.length > 0) {
            for (const item of errorBody.errors) {
                if (typeof item === 'string') {
                    messages.push(item);
                } else if (item && typeof item === 'object') {
                    const prop = item.field || item.property || item.param || item.key;
                    const msg = item.message || item.msg || (item.constraints ? Object.values(item.constraints).join(', ') : JSON.stringify(item));
                    if (prop && msg) {
                        messages.push(`${this.getFieldLabel(prop)}: ${msg}`);
                    } else if (msg) {
                        messages.push(msg);
                    }
                }
            }
        }

        // 2. If errors is an object: e.g. { storeId: 'Store is required' }
        if (errorBody?.errors && typeof errorBody.errors === 'object' && !Array.isArray(errorBody.errors)) {
            for (const [key, val] of Object.entries(errorBody.errors)) {
                let msg = '';
                if (typeof val === 'string') {
                    msg = val;
                } else if (Array.isArray(val)) {
                    msg = val.filter(Boolean).join(', ');
                } else if (val && typeof val === 'object') {
                    msg = (val as any).message || JSON.stringify(val);
                }
                if (msg) {
                    messages.push(`${this.getFieldLabel(key)}: ${msg}`);
                }
            }
        }

        // 3. If message is an array: e.g. NestJS class-validator format
        if (Array.isArray(errorBody?.message) && errorBody.message.length > 0) {
            for (const msgItem of errorBody.message) {
                if (typeof msgItem === 'string') {
                    messages.push(msgItem);
                } else if (msgItem && typeof msgItem === 'object') {
                    const prop = msgItem.field || msgItem.property;
                    const msg = msgItem.message || (msgItem.constraints ? Object.values(msgItem.constraints).join(', ') : JSON.stringify(msgItem));
                    if (prop && msg) {
                        messages.push(`${this.getFieldLabel(prop)}: ${msg}`);
                    } else if (msg) {
                        messages.push(msg);
                    }
                }
            }
        } else if (typeof errorBody?.message === 'string' && errorBody.message.trim()) {
            messages.push(errorBody.message.trim());
        }

        // 4. If error property is string
        if (messages.length === 0 && typeof errorBody?.error === 'string' && errorBody.error.trim()) {
            messages.push(errorBody.error.trim());
        }

        // 5. If err.message is string
        if (messages.length === 0 && typeof err?.message === 'string' && err.message.trim()) {
            messages.push(err.message.trim());
        }

        const fallback = this.requestId
            ? this.t('errorMessages.mrUpdateError', 'Error updating material request.')
            : this.t('errorMessages.mrSaveError', 'Error saving material request.');

        const uniqueMessages = Array.from(new Set(messages.map(m => this.sanitizeErrorMessage(m)))).filter(Boolean);
        return uniqueMessages.length > 0 ? uniqueMessages.join('; ') : fallback;
    }

    private sanitizeErrorMessage(raw: string): string {
        if (!raw) return '';
        const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
        if (lines.length > 3) {
            return lines.slice(0, 2).join(' - ');
        }
        return raw.trim();
    }

    cancel(): void {
        if (this.isModal) return;
        this.router.navigateByUrl(this.returnUrl);
    }

    private payload(isSubmit: boolean): any {
        const value = this.form.getRawValue();
        return {
            mrDate: value.mrDate,
            departmentId: value.departmentId,
            storeId: value.storeId,
            vehicleId: value.vehicleId || null,
            remarks: value.remarks,
            submit: isSubmit,
            materialRequestDetails: value.materialRequestDetails.map((detail: any): any => ({
                id: detail['id'] ?? undefined,
                itemGroupId: detail['itemGroupId'],
                itemSubGroupId: detail['itemSubGroupId'],
                itemId: detail['itemId'],
                itemName: detail['itemOption']?.nameCode || undefined,
                itemDescription: detail['itemDescription'],
                uom: detail['uom'],
                requestedQty: detail['requestedQty'],
                needDate: detail['needDate'],
                remarks: detail['remarks']
            }))
        };
    }

    private date(value: string | Date | null | undefined): Date | null {
        if (!value) return null;
        const d = new Date(value);
        return isNaN(d.getTime()) ? null : d;
    }

    private load(id: string): void {
        this.service
            .detailMaterialRequest(id, {
                include: {
                    department: { select: { id: true, nameCode: true, name: true } },
                    store: { select: { id: true, storeName: true } },
                    vehicle: { select: { id: true, vehicleNumber: true } },
                    status: { select: { codeValue: true } },
                    materialRequestDetails: {
                        include: {
                            itemGroup: { select: { id: true, nameCode: true, itemGroupName: true } },
                            itemSubGroup: { select: { id: true, nameCode: true, itemSubGroupName: true } },
                            item: { select: { id: true, nameCode: true, itemCode: true, uom: true, itemName: true, itemDescription: true } }
                        }
                    }
                }
            })
            .subscribe({
                next: (response: any) => {
                    const data = this.responseData(response);
                    if (data) {
                        this.patch(data);
                    }
                },
                error: (err: any) => {
                    console.error('Failed to load material request details:', err);
                }
            });
    }

    private patch(data: any): void {
        if (!data) return;

        const statusVal =
            data?.status?.codeValue ||
            (typeof data?.status === 'string' ? data.status : '') ||
            data?.statusName ||
            '';
        const normalized = String(statusVal).trim().toLowerCase().replace(/[\s_-]+/g, ' ');
        if (['submitted', 'approved'].includes(normalized)) {
            this.isReadOnly = true;
        }

        const deptOption = data.department
            ? { id: data.department.id || data.departmentId, nameCode: data.department.nameCode || data.department.name }
            : (data.departmentId ? { id: data.departmentId, nameCode: data.departmentName || data.departmentCode } : null);

        const storeOption = data.store
            ? { id: data.store.id || data.storeId, storeName: data.store.storeName }
            : (data.storeId ? { id: data.storeId, storeName: data.storeName } : null);

        const vehicleOption = data.vehicle
            ? { id: data.vehicle.id || data.vehicleId, vehicleNumber: data.vehicle.vehicleNumber }
            : (data.vehicleId ? { id: data.vehicleId, vehicleNumber: data.vehicleNumber } : null);

        this.selected = {
            department: deptOption,
            store: storeOption,
            vehicle: vehicleOption
        };

        this.form.patchValue(
            {
                mrDate: this.date(data.mrDate),
                departmentId: data.departmentId || data.department?.id || null,
                storeId: data.storeId || data.store?.id || null,
                vehicleId: data.vehicleId || data.vehicle?.id || null,
                remarks: data.remarks || ''
            },
            { emitEvent: false }
        );

        this.details.clear();
        const details = data.materialRequestDetails || data.details || [];
        details.forEach((detail: any) => {
            const itemGroupOption = detail.itemGroup
                ? { id: detail.itemGroup.id || detail.itemGroupId, nameCode: detail.itemGroup.nameCode || detail.itemGroup.itemGroupName }
                : (detail.itemGroupId ? { id: detail.itemGroupId, nameCode: detail.itemGroupName || detail.itemGroupCode } : null);

            const itemSubGroupOption = detail.itemSubGroup
                ? { id: detail.itemSubGroup.id || detail.itemSubGroupId, nameCode: detail.itemSubGroup.nameCode || detail.itemSubGroup.itemSubGroupName }
                : (detail.itemSubGroupId ? { id: detail.itemSubGroupId, nameCode: detail.itemSubGroupName } : null);

            const itemOption = detail.item
                ? {
                    id: detail.item.id || detail.itemId,
                    nameCode: detail.item.nameCode || detail.item.itemName || detail.itemName || detail.item.itemCode,
                    itemCode: detail.item.itemCode,
                    uom: detail.item.uom || detail.uom
                }
                : (detail.itemId ? { id: detail.itemId, nameCode: detail.itemName || detail.itemCode, uom: detail.uom } : null);

            const row = this.createDetailRow({
                id: detail.id || undefined,
                itemGroupId: detail.itemGroupId || detail.itemGroup?.id || null,
                itemGroup: itemGroupOption || undefined,
                itemSubGroupId: detail.itemSubGroupId || detail.itemSubGroup?.id || null,
                itemSubGroup: itemSubGroupOption || undefined,
                itemId: detail.itemId || detail.item?.id || null,
                item: itemOption || undefined,
                itemDescription: detail.itemDescription || detail.item?.itemDescription || detail.item?.itemName || detail.itemName || '',
                uom: detail.uom || detail.item?.uom || '',
                requestedQty: detail.requestedQty ?? detail.qty ?? null,
                needDate: detail.needDate,
                remarks: detail.remarks || ''
            });

            this.details.push(row);
            if (this.isReadOnly) {
                row.disable({ emitEvent: false });
            }
        });

        if (this.isReadOnly) {
            this.form.disable({ emitEvent: false });
        }

        this.syncTableData();
        this.cdr.markForCheck();
    }

    private responseData(response: unknown): any {
        const result = response as { data?: { data?: any } | any };
        const data = result?.data;
        if (data && typeof data === 'object' && 'data' in data) {
            return data.data;
        }
        return data || response;
    }
}
