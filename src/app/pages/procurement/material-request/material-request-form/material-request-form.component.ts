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
import { DEPARTMENT_ENDPOINTS, ITEM_ENDPOINTS, ITEM_GROUP_ENDPOINTS, ITEM_SUB_GROUP_ENDPOINTS, STORE_ENDPOINTS } from '@/apiEndPoint';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { UtilityService } from '@/layout/service/utility.service';
import { ProcurementService } from '../../procurement.service';
import { SessionContextService } from '@/core/session/session-context.service';

interface Option {
    id: string;
    nameCode?: string;
    storeName?: string;
    itemCode?: string;
    uom?: string;
}

interface Detail {
    id?: string;
    itemId: string | null;
    item?: Option;
    itemDescription?: string | null;
    itemSubGroupId: string | null;
    itemSubGroup?: Option;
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
    itemGroupId: string | null;
    remarks: string | null;
    materialRequestDetails?: Detail[];
    department?: Option;
    store?: Option;
    itemGroup?: Option;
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
        itemGroup: ITEM_GROUP_ENDPOINTS.GET_ALL,
        itemSubGroup: ITEM_SUB_GROUP_ENDPOINTS.GET_ALL,
        item: ITEM_ENDPOINTS.GET_ALL
    };

    readonly payloads = {
        department: { sortBy: 'nameCode', sortOrder: 'asc', select: { id: true, nameCode: true } },
        store: { sortBy: 'storeName', sortOrder: 'asc', select: { id: true, storeName: true }, filters: { locationId: this.sessionContext.branchId() } },
        itemGroup: { sortBy: 'nameCode', sortOrder: 'asc', select: { id: true, nameCode: true } }
    };

    readonly form = this.fb.group({
        mrDate: [null as Date | null, Validators.required],
        departmentId: [null as string | null, Validators.required],
        storeId: [null as string | null, Validators.required],
        itemGroupId: [null as string | null, Validators.required],
        remarks: [''],
        materialRequestDetails: this.fb.array<FormGroup>([])
    });

    readonly detailForm = this.fb.group({
        id: [null as string | null],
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
    @Input() isModal = false;

    showDetailForm = false;
    readonly minDate = new Date();
    requestId: string | null = null;
    editingDetailIndex: number | null = null;
    private returnUrl = '/procurement/material-request';

    selected = {
        department: null as Option | null,
        store: null as Option | null,
        itemGroup: null as Option | null
    };

    tableData: any[] = [];
    tableColumns: SortableFilterColumn[] = [];

    ngOnInit(): void {
        this.tableColumns = [
            {
                key: 'itemSubGroupId',
                header: this.t('label.itemSubGroup', 'Item Sub Group'),
                getValue: (row: any) => {
                    const opt = row?.get ? row.get('itemSubGroupOption')?.value : row?.itemSubGroupOption;
                    const id = row?.get ? row.get('itemSubGroupId')?.value : row?.itemSubGroupId;
                    return opt?.nameCode || opt?.label || id || '';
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

        const info = (window.history.state?.info ?? {}) as { initialValue?: any; returnUrl?: string; viewOnly?: boolean };
        this.requestId = this.editId || this.materialRequestId || info.initialValue?.id || null;
        this.returnUrl = info.returnUrl || this.returnUrl;
        this.isReadOnly = this.isReadOnly || this.viewOnly || Boolean(info.viewOnly);

        this.form.controls.itemGroupId.valueChanges.subscribe(() => this.clearItemGroupDependencies());

        this.detailForm.get('itemSubGroupId')?.valueChanges.subscribe(() => {
            this.detailForm.patchValue({ itemId: null, itemOption: null, itemDescription: '', uom: '' }, { emitEvent: false });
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
            filters: { itemGroupId: this.form.controls.itemGroupId.value }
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

        row.get('itemSubGroupId')?.valueChanges.subscribe(() => {
            row.patchValue({ itemId: null, itemOption: null, itemDescription: '', uom: '' }, { emitEvent: false });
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

    onDetailItemSubGroupSelected(itemSubGroup: Option | null): void {
        this.detailForm.patchValue({
            itemSubGroupOption: itemSubGroup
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
                itemGroupId: null,
                remarks: ''
            },
            { emitEvent: false }
        );
        this.selected = { department: null, store: null, itemGroup: null };
        this.details.clear();
        this.syncTableData();
    }

    saveDetail(): void {
        if (this.detailForm.invalid) {
            this.detailForm.markAllAsTouched();
            this.utility.showWarn(this.t('errorMessages.formInvalid', 'Please fill all required fields.'));
            return;
        }

        const value = this.detailForm.getRawValue();
        const row = this.createDetailRow({
            id: value.id ?? undefined,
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

        this.syncTableData();
        this.cancelDetailEdit();
    }

    cancelDetailEdit(): void {
        this.editingDetailIndex = null;
        this.showDetailForm = false;
        this.detailForm.reset({
            id: null,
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
        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.utility.showWarn(this.t('errorMessages.formInvalid', 'Please fill all required fields.'));
            return;
        }

        const payload = this.payload(isSubmit);

        if (this.requestId) {
            this.service.updateMaterialRequest(this.requestId, payload).subscribe({
                next: (res: any) => {
                    this.utility.showSuccess(this.t('messages.updateSuccess', 'Material Request Form Updated Successfully.'));
                    this.cancel();
                },
                error: (err: any) => {
                    this.utility.showError(this.t('messages.updateError', 'Error updating material request.'));
                }
            });
        } else {
            this.service.addMaterialRequest(payload).subscribe({
                next: (res: any) => {
                    this.utility.showSuccess(this.t('messages.saveSuccess', 'Material Request Form Saved Successfully.'));
                    this.cancel();
                },
                error: (err: any) => {
                    this.utility.showError(this.t('messages.saveError', 'Error saving material request.'));
                }
            });
        }
    }

    cancel(): void {
        if (this.isModal) return;
        this.router.navigateByUrl(this.returnUrl);
    }

    private clearItemGroupDependencies(): void {
        this.details.controls.forEach((row) => {
            row.patchValue({
                itemSubGroupId: null,
                itemSubGroupOption: null,
                itemId: null,
                itemOption: null,
                itemDescription: '',
                uom: ''
            }, { emitEvent: false });
        });
        this.syncTableData();
    }

    private payload(isSubmit: boolean): any {
        const value = this.form.getRawValue();
        return {
            mrDate: value.mrDate,
            departmentId: value.departmentId,
            storeId: value.storeId,
            itemGroupId: value.itemGroupId,
            remarks: value.remarks,
            submit: isSubmit,
            materialRequestDetails: value.materialRequestDetails.map((detail: any): any => ({
                id: detail['id'] ?? undefined,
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
                    itemGroup: { select: { id: true, nameCode: true, itemGroupName: true } },
                    status: { select: { codeValue: true } },
                    materialRequestDetails: {
                        include: {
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

        const itemGroupOption = data.itemGroup
            ? { id: data.itemGroup.id || data.itemGroupId, nameCode: data.itemGroup.nameCode || data.itemGroup.itemGroupName }
            : (data.itemGroupId ? { id: data.itemGroupId, nameCode: data.itemGroupName || data.itemGroupCode } : null);

        this.selected = {
            department: deptOption,
            store: storeOption,
            itemGroup: itemGroupOption
        };

        this.form.patchValue(
            {
                mrDate: this.date(data.mrDate),
                departmentId: data.departmentId || data.department?.id || null,
                storeId: data.storeId || data.store?.id || null,
                itemGroupId: data.itemGroupId || data.itemGroup?.id || null,
                remarks: data.remarks || ''
            },
            { emitEvent: false }
        );

        this.details.clear();
        const details = data.materialRequestDetails || data.details || [];
        details.forEach((detail: any) => {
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
