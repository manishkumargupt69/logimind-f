import { TranslationService } from '@/core/i18n/translation.service';
import { Component, Input, OnInit, inject } from '@angular/core';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CommonModule } from '@angular/common';
import { TextareaModule } from 'primeng/textarea';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { environment } from 'src/environment/environment';
import { DatePickerModule } from 'primeng/datepicker';
import { TableModule } from 'primeng/table';
import { Router } from '@angular/router';
import { UtilityService } from '@/layout/service/utility.service';
import { DialogModule } from 'primeng/dialog';
import { filter } from 'rxjs';
import { SerialNoDialogComponent } from '@/shared/components/serial-no-dialog/serialNo-dialog.component';
import { InventoryService } from '@/pages/masterData/inventory/inventory.service';
import { GlobalService } from '@/pages/masterData/global/global.service';
import { ItemGroupService } from '@/pages/masterData/inventory/item-group/itemGroup.service';
import { StockTransferService } from '../../stock-transfer.service';
import { AdminService } from '@/pages/masterData/admin/admin.service';

@Component({
    selector: 'app-stock-transfer-form',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, SerialNoDialogComponent, FormsModule, DatePickerModule, DropdownModule, CalendarModule, InputTextModule, InputNumberModule, TextareaModule, ButtonModule, DialogModule, TableModule],
    templateUrl: './stock-transfer-form.component.html',
    styleUrls: ['./stock-transfer-form.component.scss']

})

export class StockTransferFormComponent implements OnInit {
    isSubmitDialogVisible = false;
    onSubmitDialogNo() {
        this.isSubmitDialogVisible = false;
    }
    @Input() model: any;
    @Input() mode: 'add' | 'edit' | 'dispatch' | 'receive' = 'add';
    @Input() pageFrom: 'stockTransfer' | 'dispatch' | 'receive' = 'stockTransfer';
    stockTransferForm!: FormGroup;
    stockTransferDetailsForm!: FormGroup;
    fromBranchOptions: any[] = [];
    toBranchOptions: any[] = [];
    fromStoreOptions: any[] = [];
    toStoreOptions: any[] = [];
    isReadOnly: boolean = false;
    isDispatch: boolean = false;
    isReceive: boolean = false;
    dispatchDate: Date | null = null;
    receiveDate: Date | null = null;
    itemGroupOptions: any[] = [];
    itemSubGroupOptions: any[] = [];
    itemOptions: any[] = [];
    itemStatusOptions: any[] = [];
    inventoryOptions: any[] = [];
    private availableInventoryStatusId: number | null = null;
    private availableStockStatusId: number | null = null;
    isEditMode: boolean = false;
    DetailsEditIndex: number | null = null;
    serialQty: number = 0;
    serialRowIndex: number | null = null;
    serialDialogVisible: boolean = false;
    initialSerials: string[] = [];
    get lines(): FormArray {
        return this.stockTransferForm.get('lines') as FormArray;
    }
    endpoints = {
        po: 'po/search-po',
        quickCode: 'quick/search-generalCode',
        branch: 'location/search-location',
        itemGroup: 'itemGroup/search-itemGroup',
        store: 'store/search-store',
        item: 'item/search-item',
    };
    tabularVisibility: { [key: string]: boolean } = {
        lines: false,
    };
    locationError: string | null = null;
    readonly translationService = inject(TranslationService);
    readonly t = this.translationService.translate.bind(this.translationService);

    get headerReadOnly(): boolean {
        return this.isReadOnly || this.isDispatch || this.isReceive;
    }

    constructor(
        private fb: FormBuilder,
        private adminService: AdminService,
        private inventoryService: InventoryService,
        private commonFunctionService: CommonFunctionService,
        private stockService: StockTransferService,
        private quickService: GlobalService,
        private router: Router,
        private utilityService: UtilityService
    ) { }

    ngOnInit(): void {
        this.stockTransferForm = this.fb.group({
            stockTransferDate: ['', Validators.required],
            fromLocationId: ['', Validators.required],
            fromStoreId: ['', Validators.required],
            toLocationId: ['', Validators.required],
            toStoreId: [''],
            itemGroupId: [''],
            reason: [''],
            remarks: [''],
            lines: this.fb.array([]),
        });
        this.stockTransferDetailsForm = this.fb.group({
            itemSubGroupId: ['', Validators.required],
            itemId: ['', Validators.required],
            uom: [''],
            stockStatusId: ['', Validators.required],
            inventoryStatusId: ['', Validators.required],
            availableQty: ['', Validators.required],
            requestedQty: [0, Validators.required],
            dispatchedQty: [0],
            receivedQty: [0],
            serialNo: [[]],
        });
        this.loadBranchOptions();
        this.loadItemGroupOptions();
        const navigation = (window as any).history.state;
        const info = navigation?.info;
        if (info?.viewOnly) {
            this.isReadOnly = true;
        }
        this.pageFrom = info?.mode || 'stockTransfer';
        if (info?.mode === 'dispatch') { this.isDispatch = true; }
        if (info?.mode === 'receive') { this.isReceive = true; }
        if (this.isDispatch) {
            this.dispatchDate = this.dispatchDate ?? new Date();
        }
        if (this.isReceive) {
            this.receiveDate = this.receiveDate ?? new Date();
        }
        this.stockTransferForm.get('fromLocationId')?.valueChanges.subscribe((locationId) => {
            this.stockTransferForm.get('fromStoreId')?.reset('');
            if (locationId) {
                this.loadFromStoreOptions(locationId);
            } else {
                this.fromStoreOptions = [];
            }
            this.validateLocations();
        });
        this.stockTransferForm.get('toLocationId')?.valueChanges.subscribe((locationId) => {
            this.stockTransferForm.get('toStoreId')?.reset('');
            if (locationId) {
                this.loadToStoreOptions(locationId);
            } else {
                this.toStoreOptions = [];
            }
            this.validateLocations();
        });
        this.stockTransferForm.get('itemGroupId')?.valueChanges.subscribe((itemGroupId) => {
            if (itemGroupId) {
                this.loadItemSubGroupOptions(itemGroupId);
                this.stockTransferForm.get('itemSubGroupId')?.setValue(null);
                this.resetDetailsForm();
                this.lines.clear();
            } else {
                this.itemSubGroupOptions = [];
                this.stockTransferForm.get('itemSubGroupId')?.setValue(null);
            }
        });
        this.stockTransferDetailsForm.get('itemSubGroupId')?.valueChanges.subscribe((itemSubGroupId) => {
            if (itemSubGroupId) {
                this.loadItemOptions(itemSubGroupId);
                this.stockTransferDetailsForm.get('itemId')?.setValue(null);
            } else {
                this.itemOptions = [];
                this.stockTransferDetailsForm.get('itemId')?.setValue(null);
            }
        });
        this.loadItemStatusOptions();
        this.loadInventoryStatusOptions();
        this.stockTransferDetailsForm.get('itemId')?.valueChanges.subscribe((value) => this.patchValuefromItemSelection(value));
        const triggerAvailableQty = () => {
            const statusId = this.stockTransferDetailsForm.get('stockStatusId')?.value;
            const inventoryStatusId = this.stockTransferDetailsForm.get('inventoryStatusId')?.value;
            const itemId = this.stockTransferDetailsForm.get('itemId')?.value;
            const locationId = this.stockTransferForm.get('fromLocationId')?.value;
            const storeId = this.stockTransferForm.get('fromStoreId')?.value;
            if (statusId && inventoryStatusId && itemId && locationId && storeId) {
                this.patchAvailableQty();
            }
        };
        this.stockTransferDetailsForm.get('stockStatusId')!.valueChanges.subscribe(triggerAvailableQty);
        this.stockTransferDetailsForm.get('inventoryStatusId')!.valueChanges.subscribe(triggerAvailableQty);
        this.stockTransferDetailsForm.get('itemId')!.valueChanges.subscribe(triggerAvailableQty);
        this.stockTransferForm.get('fromLocationId')!.valueChanges.subscribe(triggerAvailableQty);
        this.stockTransferForm.get('fromStoreId')!.valueChanges.subscribe(triggerAvailableQty);
        this.isEditMode = !!info?.initialValue?.id;
        if (this.isEditMode) {
            this.fetchAndPatchStockTransfer(info.initialValue.id);
        }
        // Add validation for requestedQty <= availableQty
        this.stockTransferDetailsForm.get('requestedQty')?.valueChanges.subscribe((requestedQty) => {
            const availableQty = this.stockTransferDetailsForm.get('availableQty')?.value;
            if (requestedQty != null && availableQty != null && requestedQty > availableQty) {
                this.utilityService.showWarn(this.t('errorMessages.requestedQtyExceedsAvailable', 'Requested Qty cannot be greater than Available Qty.'));
                this.stockTransferDetailsForm.get('requestedQty')?.setValue(availableQty);
            }
        });
        this.stockTransferDetailsForm.get('requestedQty')?.valueChanges.subscribe(() => {
            this.stockTransferDetailsForm.get('dispatchedQty')?.updateValueAndValidity();
            this.stockTransferDetailsForm.get('receivedQty')?.updateValueAndValidity();
        });
        this.stockTransferForm.get('fromStoreId')?.valueChanges.subscribe((storeId) => {
            if (storeId !== null && storeId !== '') {
                this.onFromStoreValueChange();
            }
        });
        this.lines.valueChanges.subscribe(() => {
            for (let i = 0; i < this.lines.length; i++) {
                const row = this.lines.at(i);
                const requestedQty = row.get('requestedQty')?.value;
                const dispatchedQty = row.get('dispatchedQty')?.value;
                const receivedQty = row.get('receivedQty')?.value;
                // Validate dispatchedQty
                if (dispatchedQty != null && requestedQty != null && dispatchedQty > requestedQty) {
                    this.utilityService.showWarn(
                        this.t('errorMessages.dispatchQtyExceedsRequested', `Row ${i + 1}: Dispatch Qty cannot be greater than Requested Qty.`));
                    row.get('dispatchedQty')?.setValue(requestedQty);
                    row.get('dispatchedQty')?.updateValueAndValidity();
                }
                // Validate receivedQty
                if (receivedQty != null && dispatchedQty != null && receivedQty > dispatchedQty) {
                    this.utilityService.showWarn(
                        this.t('errorMessages.receivedQtyExceedsDispatched', `Row ${i + 1}: Received Qty cannot be greater than Dispatched Qty.`));
                    row.get('receivedQty')?.setValue(dispatchedQty);
                    row.get('receivedQty')?.updateValueAndValidity();
                }
            }
        });
    }

    // Custom validator for dispatchQty
    dispatchQtyValidator(control: any) {
        if (!this.stockTransferDetailsForm) return null;
        const requestedQty = this.stockTransferDetailsForm.get('requestedQty')?.value;
        if (control.value != null && requestedQty != null && control.value > requestedQty) {
            return { dispatchQtyExceeds: true };
        }
        return null;
    }

    // Custom validator for receivedQty
    receivedQtyValidator(control: any) {
        if (!this.stockTransferDetailsForm) return null;
        const requestedQty = this.stockTransferDetailsForm.get('requestedQty')?.value;
        if (control.value != null && requestedQty != null && control.value > requestedQty) {
            return { receivedQtyExceeds: true };
        }
        return null;
    }

    private onFromStoreValueChange() {
        if (this.lines.length > 0) {
            const locationId = this.stockTransferForm.get('fromLocationId')?.value;
            for (let i = 0; i < this.lines.length; i++) {
                const row = this.lines.at(i);
                const itemId = row.get('itemId')?.value;
                const stockStatusId = row.get('stockStatusId')?.value;
                const inventoryStatusId = row.get('inventoryStatusId')?.value;
                if (itemId && stockStatusId && inventoryStatusId) {
                    const payload: any = {
                        filters: {
                            stockStatusId: stockStatusId,
                            inventoryStatusId: inventoryStatusId,
                            locationId: locationId,
                            storeId: this.stockTransferForm.get('fromStoreId')?.value,
                            itemId: itemId,
                        }
                    };
                    this.inventoryService.getOnHandInventoryList(payload).subscribe((res: any) => {
                        const qty = res?.data?.data?.[0]?.stockQty ?? 0;
                        row.patchValue({ availableQty: qty });
                    });
                }
            }
        }
    }
    private validateLocations() {
        const fromLocation = this.stockTransferForm.get('fromLocationId')?.value;
        const toLocation = this.stockTransferForm.get('toLocationId')?.value;
        if (fromLocation && toLocation && fromLocation === toLocation) {
            this.utilityService.showWarn(
                this.t('errorMessages.sameFromToLocation', 'From Location and To Location cannot be the same.')
            );
        } else {
            this.locationError = null;
        }
    }
    private patchAvailableQty(): void {
        const payload: any = {
            filters: {
                stockStatusId: this.stockTransferDetailsForm.get('stockStatusId')?.value,
                inventoryStatusId: this.stockTransferDetailsForm.get('inventoryStatusId')?.value,
                locationId: this.stockTransferForm.get('fromLocationId')?.value,
                storeId: this.stockTransferForm.get('fromStoreId')?.value,
                itemId: this.stockTransferDetailsForm.get('itemId')?.value
            }
        };

        this.inventoryService.getOnHandInventoryList(payload).subscribe((res: any) => {
            const qty = res?.data?.data?.[0]?.stockQty ?? 0;
            this.stockTransferDetailsForm.patchValue({ availableQty: qty });
        });
    }


    fetchAndPatchStockTransfer(id: string): void {
        const linesInclude: any = {
            "stockStatus": { "select": { "nameCode": true } },
            "inventoryStatus": { "select": { "status": true, "code": true, "id": true, "nameCode": true } },
            "item": { "select": { "itemName": true, "serialNumber": true, id: true } },
        };
        const functionToCall: any = {
            'dispatch': this.stockService.detailDispatchStockTransfer.bind(this.stockService),
            'receive': this.stockService.detailReceiveStockTransfer.bind(this.stockService)
        }
        const serviceFunction = functionToCall[this.pageFrom] || this.stockService.detailStockTransfer.bind(this.stockService);
        serviceFunction(id, {
            include: {
                internalStockSerial: true,
                "fromLocation": { "select": { "branchName": true } },
                "toLocation": { "select": { "branchName": true } },
                "status": { "select": { "codeValue": true } },
                "lines": {
                    "include": linesInclude
                }
            }
        }).subscribe({
            next: (res: any) => {
                const data = res?.data?.data;
                if (!data) return;
                let dateValue = data.stockTransferDate ?? '';
                if (dateValue && typeof dateValue === 'string') {
                    dateValue = dateValue.includes('T') ? new Date(dateValue) : new Date(dateValue.replace(' ', 'T'));
                }
                let dispatchDateValue = data.dispatchDate ?? null;
                if (dispatchDateValue && typeof dispatchDateValue === 'string') {
                    dispatchDateValue = dispatchDateValue.includes('T')
                        ? new Date(dispatchDateValue)
                        : new Date(dispatchDateValue.replace(' ', 'T'));
                }
                let receiveDateValue = data.receiveDate ?? null;
                if (receiveDateValue && typeof receiveDateValue === 'string') {
                    receiveDateValue = receiveDateValue.includes('T')
                        ? new Date(receiveDateValue)
                        : new Date(receiveDateValue.replace(' ', 'T'));
                }
                this.stockTransferForm.patchValue({
                    stockTransferDate: dateValue,
                    fromLocationId: data.fromLocationId ?? '',
                    fromStoreId: data.fromStoreId ?? '',
                    toLocationId: data.toLocationId ?? '',
                    toStoreId: data.toStoreId ?? '',
                    itemGroupId: data.itemGroupId ?? '',
                    reason: data.reason ?? '',
                    remarks: data.remarks ?? ''
                });
                if (dispatchDateValue) this.dispatchDate = dispatchDateValue as Date;
                if (receiveDateValue) this.receiveDate = receiveDateValue as Date;
                // Patch lines (details) directly using createStockTransferDetailFormGroup
                this.lines.clear();
                (data.lines || []).forEach((row: any, idx: number) => {
                    if ((!row.internalStockSerial || row.internalStockSerial.length === 0) && Array.isArray(data.internalStockSerial)) {
                        row.internalStockSerial = data.internalStockSerial.filter((s: any) =>
                            (s.internalStockLineId && s.internalStockLineId === row.id) || (s.itemId && s.itemId === row.itemId)
                        );
                    }
                    this.lines.push(this.createStockTransferDetailFormGroup(row, idx));
                });
            },
            error: (err: any) => {
                this.utilityService.showError(err?.message);
            }
        });
    }
    loadItemStatusOptions() {
        this.quickService.getStockStatus({
            sortBy: 'nameCode', sortOrder: 'asc'
        }).subscribe((res: any) => {
            this.itemStatusOptions = (res?.data?.data || []).map((item: any) => ({
                label: item.nameCode,
                value: item.id
            }));

            // Set Available ID after loading options
            this.setAvailableStockStatusId();

            // Set default value in stockTransferDetailsForm if not already set
            if (!this.stockTransferDetailsForm.get('stockStatusId')?.value) {
                const availableStockId = this.getAvailableStockStatusId();
                if (availableStockId) {
                    this.stockTransferDetailsForm.patchValue({ stockStatusId: availableStockId });
                }
            }
        });
    }

    loadBranchOptions() {
        this.adminService.getLocation({
            sortBy: 'nameCode', sortOrder: 'asc'
        }).subscribe((res: any) => {
            this.toBranchOptions = this.fromBranchOptions = (res?.data?.data || []).map((item: any) => ({
                label: item.nameCode,
                value: item.id
            }));
        });
    }

    loadFromStoreOptions(locationId: string) {
        this.inventoryService.getStore({ filters: { locationId } }).subscribe((res: any) => {
            this.fromStoreOptions = (res?.data?.data || []).map((item: any) => ({
                label: item.storeName,
                value: item.id
            }));
        });
    }

    loadToStoreOptions(locationId: string) {
        this.inventoryService.getStore({ filters: { locationId } }).subscribe((res: any) => {
            this.toStoreOptions = (res?.data?.data || []).map((item: any) => ({
                label: item.storeName,
                value: item.id
            }));
        });
    }

    loadItemOptions(itemSubGroupId?: string) {
        const params: any = {
            sortBy: 'nameCode',
            sortOrder: 'asc',
        };
        if (itemSubGroupId) {
            params.filters = { itemSubGroupId };
        }
        this.inventoryService.getItem(params).subscribe((res: any) => {
            this.itemOptions = (res?.data?.data || []).map((item: any) => ({
                label: item.nameCode,
                value: item.id,
                fullData: item
            }));
        });
    }
    loadItemGroupOptions() {
        this.inventoryService.getItemGroup({
            sortBy: 'nameCode',
            sortOrder: 'asc'
        }).subscribe((res: any) => {
            this.itemGroupOptions = (res?.data?.data || []).map((item: any) => ({
                label: item.nameCode,
                value: item.id
            }));
        });
    }

    loadItemSubGroupOptions(itemGroupId?: string) {
        const params: any = {
            sortBy: 'nameCode',
            sortOrder: 'asc'
        };
        if (itemGroupId) {
            params.filters = { itemGroupId };
        }
        this.inventoryService.getItemSubGroup(params).subscribe((res: any) => {
            this.itemSubGroupOptions = (res?.data?.data || []).map((item: any) => ({
                label: item.nameCode,
                value: item.id
            }));
        });
    }
    onItemGroupDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const endpoint = `${environment.baseUrls.api}${this.endpoints.itemGroup}`;
        this.commonFunctionService.typeaheadDropdown(
            endpoint,
            searchTerm,
            'nameCode',
            { sortBy: 'nameCode', sortOrder: 'asc' }
        ).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            this.itemGroupOptions = arr.map((s: any) => ({
                value: s.id,
                label: s.nameCode,
            }));
        });
    }

    onBranchDropdownTypeahead(event: any, type: 'from' | 'to') {
        const searchTerm = event?.filter ?? '';
        const endpoint = `${environment.baseUrls.api}${this.endpoints.branch}`;
        this.commonFunctionService.typeaheadDropdown(
            endpoint,
            searchTerm,
            'nameCode',
            { sortBy: 'nameCode', sortOrder: 'asc' }
        ).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            if (arr?.length && type === 'from') {
                this.fromBranchOptions = arr.map((s: any) => ({
                    value: s.id,
                    label: s.nameCode,
                }));
            } else if (arr?.length && type === 'to') {
                this.toBranchOptions = arr.map((s: any) => ({
                    value: s.id,
                    label: s.nameCode,
                }));
            }
        });
    }

    onToStoreDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const endpoint = `${environment.baseUrls.api}${this.endpoints.store}`;
        this.commonFunctionService.typeaheadDropdown(
            endpoint,
            searchTerm,
            'storeName',
            { sortBy: 'storeName', sortOrder: 'asc', filters: { locationId: this.stockTransferForm.get('toLocationId')?.value } },
        ).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            this.toStoreOptions = arr.map((s: any) => ({
                value: s.id,
                label: s.storeName,
            }));
        });
    }
    onFromStoreDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const endpoint = `${environment.baseUrls.api}${this.endpoints.store}`;
        this.commonFunctionService.typeaheadDropdown(
            endpoint,
            searchTerm,
            'storeName',
            { sortBy: 'storeName', sortOrder: 'asc', filters: { locationId: this.stockTransferForm.get('fromLocationId')?.value } },
        ).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            this.fromStoreOptions = arr.map((s: any) => ({
                value: s.id,
                label: s.storeName,
            }));
        });
    }

    onItemSubGroupDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const itemGroupId = this.stockTransferForm.get('itemGroupId')?.value;
        const params: any = {
            sortBy: 'nameCode',
            sortOrder: 'asc',
            filters: {}
        };
        if (itemGroupId) {
            params.filters.itemGroupId = itemGroupId;
        }
        if (searchTerm) {
            params.filters.nameCode = { contains: searchTerm };
        }
        this.inventoryService.getItemSubGroup(params).subscribe((res: any) => {
            this.itemSubGroupOptions = (res?.data?.data || []).map((item: any) => ({
                label: item.nameCode,
                value: item.id
            }));
        });
    }
    loadInventoryStatusOptions() {
        this.inventoryService.getInventoryStatus({
            page: 1,
            limit: 25,
            sortBy: 'status',
            sortOrder: 'asc',
            select: { code: true, status: true, id: true, nameCode: true }
        }).subscribe((res: any) => {
            this.inventoryOptions = (res?.data?.data || []).map((item: any) => ({
                label: item.nameCode,
                value: item.id
            }));

            // Set Available ID after loading options
            this.setAvailableInventoryStatusId();

            // Set default value in stockTransferDetailsForm if not already set
            if (!this.stockTransferDetailsForm.get('inventoryStatusId')?.value) {
                const availableId = this.getAvailableInventoryStatusId();
                if (availableId) {
                    this.stockTransferDetailsForm.patchValue({ inventoryStatusId: availableId });
                }
            }
        });
    }

    onInventoryStatusDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const params: any = {
            page: 1,
            limit: 25,
            sortBy: 'status',
            sortOrder: 'asc',
            select: { code: true, status: true, id: true, nameCode: true }
        };
        if (searchTerm) {
            params.filters = { nameCode: { contains: searchTerm } };
        }
        this.inventoryService.getInventoryStatus(params).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            this.inventoryOptions = arr.map((s: any) => ({
                value: s.id,
                label: s.nameCode,
            }));
        });
    }

    private setAvailableInventoryStatusId() {
        const availableOption = this.inventoryOptions.find(
            opt => opt.label?.toLowerCase() === 'new (new)'
        );
        if (availableOption) {
            this.availableInventoryStatusId = availableOption.value;
        }
    }

    private getAvailableInventoryStatusId(): number | null {
        if (this.availableInventoryStatusId !== null) {
            return this.availableInventoryStatusId;
        }
        const availableOption = this.inventoryOptions.find(
            opt => opt.label?.toLowerCase() === 'new (new)'
        );
        if (availableOption) {
            this.availableInventoryStatusId = availableOption.value;
            return availableOption.value;
        }
        return null;
    }

    // Helper method to cache the Available stock status ID
    private setAvailableStockStatusId() {
        const availableOption = this.itemStatusOptions.find(
            opt => opt.label?.toLowerCase() === 'available (avl)'
        );
        if (availableOption) {
            this.availableStockStatusId = availableOption.value;
        }
    }

    // Helper method to get Available stock status ID
    private getAvailableStockStatusId(): number | null {
        if (this.availableStockStatusId !== null) {
            return this.availableStockStatusId;
        }
        const availableOption = this.itemStatusOptions.find(
            opt => opt.label?.toLowerCase() === 'available (avl)'
        );
        if (availableOption) {
            this.availableStockStatusId = availableOption.value;
            return availableOption.value;
        }
        return null;
    }

    getInventoryStatusLabel(id: number | string): string {
        const status = this.inventoryOptions.find((m: any) => m.value === id);
        return status ? status.label : id?.toString() || '';
    }

    onItemStatusDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const endpoint = `${environment.baseUrls.api}${this.endpoints.quickCode}`;
        this.commonFunctionService.typeaheadDropdown(
            endpoint,
            searchTerm,
            'codeValue',
            { filters: { codeType: 'StockStatus' }, sortBy: 'codeValue', sortOrder: 'asc' }
        ).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            this.itemStatusOptions = arr.map((s: any) => ({
                value: s.id,
                label: s.codeValue,
            }));
        });
    }

    onItemDropdownTypeahead(event: any) {
        const searchTerm = event?.filter ?? '';
        const endpoint = `${environment.baseUrls.api}${this.endpoints.item}`;
        this.commonFunctionService.typeaheadDropdown(
            endpoint,
            searchTerm,
            'nameCode',
            { sortBy: 'nameCode', sortOrder: 'asc', filters: { itemSubGroupId: this.stockTransferDetailsForm.get('itemSubGroupId')?.value } },
        ).subscribe((res: any) => {
            const arr = res?.data?.data || [];
            this.itemOptions = arr.map((s: any) => ({
                value: s.id,
                label: s.nameCode,
                fullData: s,
            }));
        });
    }

    toggleTabularVisibility(fieldName: string): void {
        this.tabularVisibility[fieldName] = !this.tabularVisibility[fieldName];
    }

    editStockTransferDetail(index: number) {
        this.tabularVisibility['lines'] = true;
        const detail = this.lines.at(index).value;
        const serialArray = Array.isArray(detail.internalStockSerial) ? detail.internalStockSerial.map((s: any) => s.serialNo) : [];
        this.stockTransferDetailsForm.patchValue({
            itemSubGroupId: detail.itemSubGroupId ?? '',
            itemId: detail.itemId ?? '',
            uom: detail.uom ?? '',
            stockStatusId: detail.stockStatusId ?? (detail.stockStatus?.id ?? this.getAvailableStockStatusId() ?? ''),
            inventoryStatusId: detail.inventoryStatusId ?? (detail.inventoryStatus?.id ?? this.getAvailableInventoryStatusId() ?? ''),
            availableQty: detail.availableQty ?? '',
            requestedQty: detail.requestedQty ?? '',
            serialNo: [serialArray]
        });
        this.DetailsEditIndex = index;
        this.updateSrNoForStockTransferDetails();
    }

    private updateSrNoForStockTransferDetails(): void {
        const detailsArray = this.lines;
        detailsArray.controls.forEach((control, index) => {
            control.patchValue({ srNo: index + 1 }, { emitEvent: false });
        });
    }
    updateStockTransferDetail() {
        if (this.stockTransferDetailsForm.valid && this.DetailsEditIndex !== null) {
            const formValue = { ...this.stockTransferDetailsForm.value };
            const newItemId = formValue.itemId;
            const isDuplicate = this.lines.controls.some((control, index) => {
                if (index === this.DetailsEditIndex) return false; // Skip current row being edited
                const existingItemId = control.get('itemId')?.value;
                return existingItemId === newItemId;
            });
            if (isDuplicate) {
                this.utilityService.showWarn(this.t('errorMessages.itemAlreadyAdded', 'This item is already added in the list. Please select a different item.'));
                return;
            }
            let itemLabel = '';
            if (formValue.itemId && this.itemOptions && this.itemOptions.length) {
                const found = this.itemOptions.find((item: any) => item.value === formValue.itemId);
                if (found && found.label) itemLabel = found.label;
            }
            if (!itemLabel && formValue.itemLabel) {
                itemLabel = formValue.itemLabel;
            }
            this.lines.at(this.DetailsEditIndex).patchValue({ ...formValue, itemLabel });
            this.resetDetailsForm();
            this.DetailsEditIndex = null;
            this.updateSrNoForStockTransferDetails();
        }
    }
    cancelStockTransferDetailEdit() {
        this.resetDetailsForm();
        this.DetailsEditIndex = null;
    }

    deleteStockTransferDetail(index: number) {
        this.lines.removeAt(index);
        if (this.DetailsEditIndex === index) {
            this.resetDetailsForm();
            this.DetailsEditIndex = null;
        }
        this.updateSrNoForStockTransferDetails();
    }

    addStockTransferDetail() {
        if (this.stockTransferDetailsForm.valid) {
            const newItemId = this.stockTransferDetailsForm.get('itemId')?.value;
            const isDuplicate = this.lines.controls.some((control) => {
                const existingItemId = control.get('itemId')?.value;
                return existingItemId === newItemId;
            });

            if (isDuplicate) {
                this.utilityService.showWarn(this.t('errorMessages.itemAlreadyAdded', 'This item is already added in the list. Please select a different item.'));
                return;
            }
            this.lines.push(this.createStockTransferDetailFormGroup(this.stockTransferDetailsForm.value));
            this.resetDetailsForm();
            this.updateSrNoForStockTransferDetails();
        }
    }

    private resetDetailsForm() {
        const currentStockStatusId = this.stockTransferDetailsForm?.get('stockStatusId')?.value;
        const currentInventoryStatusId = this.stockTransferDetailsForm?.get('inventoryStatusId')?.value;

        this.stockTransferDetailsForm.reset();

        const stockStatusToSet = currentStockStatusId || this.getAvailableStockStatusId();
        if (stockStatusToSet) {
            this.stockTransferDetailsForm.patchValue({ stockStatusId: stockStatusToSet });
        }

        const inventoryStatusToSet = currentInventoryStatusId || this.getAvailableInventoryStatusId();
        if (inventoryStatusToSet) {
            this.stockTransferDetailsForm.patchValue({ inventoryStatusId: inventoryStatusToSet });
        }
    }

    private createStockTransferDetailFormGroup(row: any, idx?: number): FormGroup {
        // Always resolve itemLabel from all possible sources
        let itemLabel = '';
        let serialNumber = false;
        if (row.itemId && this.itemOptions && this.itemOptions.length) {
            const found = this.itemOptions.find((item: any) => item.value === row.itemId);
            if (found && found.label) itemLabel = found.label;
            if (found && found.fullData) serialNumber = found.fullData.serialNumber || false; // Add this
        }

        if (!itemLabel && row.item && (row.item.nameCode || row.item.itemName)) {
            itemLabel = row.item.nameCode || row.item.itemName;
            serialNumber = row.item.serialNumber || false; // Add this from edit mode
        }
        const serialArray = Array.isArray(row.internalStockSerial) ? row.internalStockSerial.map((s: any) => typeof s === 'object' ? s.serialNo : s) : (Array.isArray(row.serialNo) ? row.serialNo : []);
        const dispatchedSerialArray = Array.isArray(row.internalStockSerial) ? row.internalStockSerial.map((s: any) => typeof s === 'object' ? s.serialNo : s) : (Array.isArray(row.dispatchedSerialNo) ? row.dispatchedSerialNo : []);
        return this.fb.group({
            srNo: idx !== undefined ? idx + 1 : row.srNo ?? '',
            itemSubGroupId: row.itemSubGroupId ?? null,
            itemId: row.itemId ?? null,
            itemLabel: itemLabel,
            serialNumber: serialNumber,
            uom: row.uom ?? '',
            stockStatusId: row.stockStatusId ?? row.stockStatus?.id ?? this.getAvailableStockStatusId() ?? null,
            inventoryStatusId: row.inventoryStatusId ?? row.inventoryStatus?.id ?? this.getAvailableInventoryStatusId() ?? null,
            availableQty: row.availableQty ?? null,
            requestedQty: row.requestedQty ?? null,
            dispatchedQty: row.dispatchedQty ?? null,
            receivedQty: row.receivedQty ?? null,
            serialNo: [serialArray],
            dispatchedSerialNo: [dispatchedSerialArray],
            internalStockSerial: [row.internalStockSerial || []]
        });
    }

    getItemSubGroupLabel(id: number | string): string {
        const item = this.itemSubGroupOptions.find((m: any) => m.value === id);
        return item ? item.label : id?.toString() || '';
    }

    getItemLabel(id: number): string {
        const item = this.itemOptions.find(m => m.value === id);
        return item ? (item.label) : id?.toString() || '';
    }

    getItemStatusLabel(id: number | string): string {
        const status = this.itemStatusOptions.find((m: any) => m.value === id);
        return status ? status.label : id?.toString() || '';
    }

    patchValuefromItemSelection(itemId: any) {
        if (!itemId) {
            return;
        }
        const selectedItem = this.itemOptions.find((item: any) => item.value === itemId);
        if (selectedItem && selectedItem.fullData) {
            const data = selectedItem.fullData;
            this.stockTransferDetailsForm.patchValue({
                uom: data.uom?.codeValue ?? data.uom ?? '',
            });
        }
    }

    get isSaveDisabled(): boolean {
        return this.stockTransferForm.invalid || this.lines.length === 0;
    }

    onCancel(): void {
        if (this.isReceive) {
            this.router.navigate(['/inventory/stock-transfer/receive-stn']);
        } else if (this.isDispatch) {
            this.router.navigate(['/inventory/stock-transfer/dispatch-stn']);
        } else {
            this.router.navigate(['/inventory/stock-transfer/generate-stn']);
        }
    }

    onReset(): void {
        this.lines.clear();
        this.resetDetailsForm();
        this.stockTransferForm.reset();
    }

    private cleanPayload(obj: any, isEdit: boolean): any {
        if (Array.isArray(obj)) {
            const cleanedArray = obj
                .map(item => this.cleanPayload(item, isEdit))
                .filter(item => item !== undefined);
            if (!isEdit && cleanedArray.length === 0) {
                return undefined; // Remove empty arrays in add mode
            }
            return cleanedArray; // Keep [] in edit mode
        }
        if (obj !== null && typeof obj === 'object') {
            const newObj: any = {};
            Object.keys(obj).forEach(key => {
                const cleanedValue = this.cleanPayload(obj[key], isEdit);
                if (cleanedValue !== undefined) {
                    newObj[key] = cleanedValue;
                }
            });
            if (Object.keys(newObj).length === 0) {
                return isEdit ? null : undefined; // null in edit, remove in add
            }
            return newObj;
        }
        // Empty string handling
        if (obj === '') {
            return isEdit ? null : undefined;
        }
        // Keep null in edit mode, remove in add mode
        if (obj === null || obj === undefined) {
            return isEdit ? null : undefined;
        }
        return obj;
    }

    onSubmitStockTransfer(isSubmit: boolean = false) {
        if (this.stockTransferForm.invalid || this.lines.length === 0) return;
        // Prevent submit if locations are same
        const fromLocation = this.stockTransferForm.get('fromLocationId')?.value || null;
        const toLocation = this.stockTransferForm.get('toLocationId')?.value || null;
        const requestQty = this.stockTransferDetailsForm.get('requestedQty')?.value || null;
        const availableQty = this.stockTransferDetailsForm.get('availableQty')?.value || null;
        if (fromLocation && toLocation && fromLocation === toLocation) {
            this.utilityService.showWarn(this.t('errorMessages.sameFromToLocation', 'From Location and To Location cannot be the same.'));
            return;
        }
        if (requestQty > availableQty) {
            this.utilityService.showWarn(this.t('errorMessages.requestedQtyExceedsAvailable', 'Requested Qty cannot be greater than Available Qty.'));
            return;
        }
        // Check for serial requirement and empty serialNo
        for (let i = 0; i < this.lines.length; i++) {
            const row = this.lines.at(i).value;
            if (this.isSerialRequired({ value: row }) && (!row.serialNo || !Array.isArray(row.serialNo) || row.serialNo.length === 0)) {
                this.utilityService.showWarn(this.t('errorMessages.addSerialNumbers', 'Please add serial numbers for all required items before submitting.'));
                return;
            }
        }
        const formValue = { ...this.stockTransferForm.value };
        if (formValue.stockTransferDate) {
            formValue.stockTransferDate = this.formatDateToISO(formValue.stockTransferDate);
        }
        const cleanedLines = this.lines.value.map((line: any) => {
            const { serialNumber, itemLabel, ...rest } = line;
            return rest;
        });
        let payload: any = {
            ...formValue,
            lines: cleanedLines
        };
        if (isSubmit) {
            payload.submit = true;
        }
        // If you have an id for edit mode, add it here
        const id = (window as any).history.state?.info?.initialValue?.id;
        //clean payload in edit mode if id not exists
        payload = this.cleanPayload(payload, id);
        const action$ = this.isEditMode && id
            ? this.stockService.updateStockTransfer(id, payload)
            : this.stockService.addStockTransfer(payload);
        action$.subscribe({
            next: (res: any) => {
                this.utilityService.showSuccess(res?.message);
                this.router.navigate(['/inventory/stock-transfer/generate-stn']);
            },
            error: (err: any) => {
                this.utilityService.showError(err?.message);
            }
        });
    }

    private formatDateToISO(date: any): string {
        if (!date) return '';
        if (typeof date === 'string' && date.includes('T')) return date; // already ISO
        if (date instanceof Date) return date.toISOString();
        // If using PrimeNG Calendar, date might be a Date object or string
        try {
            const d = new Date(date);
            return d.toISOString();
        } catch {
            return '';
        }
    }

    isDispatchSubmitDialogVisible = false;
    isReceiveSubmitDialogVisible = false;
    isReceiveSerialMismatchDialogVisible = false;
    mismatchedSerialsList: Array<{ itemLabel: string; serials: string[]; dispatchedSerials: string[] }> = [];

    onDispatchStockTransfer(isSubmit: boolean = false) {
        const info = (window as any).history.state?.info;
        const originalLines = info?.initialValue?.lines || []; // it contains the data from the selectedRow in stock transfer list
        const uiLines = this.lines.value;
        // Serial number required validation for dispatch
        for (let i = 0; i < this.lines.length; i++) {
            const row = this.lines.at(i).value;
            if (this.isSerialRequired({ value: row }) && (!row.serialNo || !Array.isArray(row.serialNo) || row.serialNo.length === 0)) {
                this.utilityService.showWarn(this.t('errorMessages.addSerialNumbers', 'Please add serial numbers for all required items before submitting.'));
                return;
            }
        }
        const cleanedLines = originalLines.map((line: any) => {
            const { item, stockStatus, itemSubGroup, internalStockSerial, ...rest } = line;
            const match = uiLines.find((uiLine: any) => uiLine.itemId === rest.itemId && uiLine.stockStatusId === rest.stockStatusId);
            if (match) {
                return {
                    ...rest,
                    dispatchedQty: match.dispatchedQty,
                    serialNo: Array.isArray(match.serialNo) ? match.serialNo : []
                };
            }
            return rest;
        });
        const payload: any = {
            dispatchDate: this.formatDateToISO(this.dispatchDate ?? new Date()),
            lines: cleanedLines
        };
        const id = info?.initialValue?.id;
        if (!id) {
            return;
        }
        this.stockService.dispatchStockTransfer(id, payload).subscribe({
            next: (res: any) => {
                this.utilityService.showSuccess(res?.message);
                this.isDispatchSubmitDialogVisible = false;
                this.router.navigate(['/inventory/stock-transfer/dispatch-stn']);
            },
            error: (err: any) => {
                this.utilityService.showError(err?.message);
            }
        });
    }

    getMismatchedSerialsForLine(line: any): string[] {
        if (!this.isReceive) return [];
        const val = line?.value || line;
        if (!val) return [];
        const enteredSerials: string[] = Array.isArray(val.serialNo) ? val.serialNo.map((s: any) => String(s).trim()) : [];
        if (enteredSerials.length === 0) return [];

        let dispatchedSerials: string[] = [];
        if (Array.isArray(val.dispatchedSerialNo) && val.dispatchedSerialNo.length > 0) {
            dispatchedSerials = val.dispatchedSerialNo.map((s: any) => String(typeof s === 'object' ? s.serialNo : s).trim());
        } else if (Array.isArray(val.internalStockSerial) && val.internalStockSerial.length > 0) {
            dispatchedSerials = val.internalStockSerial.map((s: any) => String(typeof s === 'object' ? s.serialNo : s).trim());
        }

        return enteredSerials.filter(s => s && !dispatchedSerials.includes(s));
    }

    onReceiveStockTransfer(isSubmit: boolean = false, skipMismatchCheck: boolean = false) {
        const info = (window as any).history.state?.info;
        const originalLines = info?.initialValue?.lines || [];
        const uiLines = this.lines.value;
        // Serial number required validation for receive
        for (let i = 0; i < this.lines.length; i++) {
            const row = this.lines.at(i).value;
            if (this.isSerialRequired({ value: row }) && (!row.serialNo || !Array.isArray(row.serialNo) || row.serialNo.length === 0)) {
                this.utilityService.showWarn(this.t('errorMessages.addSerialNumbers', 'Please add serial numbers for all required items before submitting.'));
                return;
            }
        }

        if (!skipMismatchCheck) {
            const mismatches: Array<{ itemLabel: string; serials: string[]; dispatchedSerials: string[] }> = [];
            for (let i = 0; i < this.lines.length; i++) {
                const row = this.lines.at(i).value;
                const notInDispatch = this.getMismatchedSerialsForLine(this.lines.at(i));
                if (notInDispatch.length > 0) {
                    let dispatchedSerials: string[] = [];
                    if (Array.isArray(row.dispatchedSerialNo) && row.dispatchedSerialNo.length > 0) {
                        dispatchedSerials = row.dispatchedSerialNo.map((s: any) => String(typeof s === 'object' ? s.serialNo : s).trim());
                    } else if (Array.isArray(row.internalStockSerial) && row.internalStockSerial.length > 0) {
                        dispatchedSerials = row.internalStockSerial.map((s: any) => String(typeof s === 'object' ? s.serialNo : s).trim());
                    }
                    const itemLabel = row.itemLabel || this.getItemLabel(row.itemId) || `Item #${i + 1}`;
                    mismatches.push({
                        itemLabel,
                        serials: notInDispatch,
                        dispatchedSerials
                    });
                }
            }
            if (mismatches.length > 0) {
                this.mismatchedSerialsList = mismatches;
                this.isReceiveSerialMismatchDialogVisible = true;
                return;
            }
        }

        this.isReceiveSerialMismatchDialogVisible = false;

        let cleanedLines: any[] = [];
        if (originalLines && originalLines.length > 0) {
            cleanedLines = originalLines.map((line: any) => {
                const { item, stockStatus, itemSubGroup, internalStockSerial, ...rest } = line;
                const match = uiLines.find((uiLine: any) => uiLine.itemId === rest.itemId && uiLine.stockStatusId === rest.stockStatusId);
                return match ? { ...rest, receivedQty: match.receivedQty, serialNo: Array.isArray(match.serialNo) ? match.serialNo : [] } : rest;
            });
        } else {
            cleanedLines = uiLines.map((line: any) => {
                const { item, stockStatus, itemSubGroup, internalStockSerial, itemLabel, serialNumber, dispatchedSerialNo, ...rest } = line;
                return {
                    ...rest,
                    serialNo: Array.isArray(rest.serialNo) ? rest.serialNo : []
                };
            });
        }

        const payload: any = {
            receiveDate: this.formatDateToISO(this.receiveDate ?? new Date()),
            lines: cleanedLines
        };
        const id = info?.initialValue?.id;
        if (!id) {
            return;
        }
        this.stockService.receiveStockTransfer(id, payload).subscribe({
            next: (res: any) => {
                this.utilityService.showSuccess(res?.message);
                this.isReceiveSubmitDialogVisible = false;
                this.router.navigate(['/inventory/stock-transfer/receive-stn']);
            },
            error: (err: any) => {
                this.utilityService.showError(err?.message);
            }
        });
    }

    confirmReceiveWithMismatch(): void {
        this.onReceiveStockTransfer(false, true);
    }

    isSerialRequired(row: any): boolean {
        // Prefer row serialNumber if present
        if (row.value && typeof row.value.serialNumber !== 'undefined') {
            return row.value.serialNumber === true;
        }
        // Fallback to itemOptions lookup
        const itemId = row.value?.itemId;
        if (itemId) {
            const found = this.itemOptions.find(opt => opt.value === itemId);
            if (found && found.fullData && found.fullData.serialNumber === true) {
                return true;
            }
        }
        return false;
    }

    openSerialDialog(rowIndex: number) {
        const row = this.lines.at(rowIndex);
        if (this.isDispatch) {
            this.serialQty = row.get('dispatchedQty')?.value || 0;
        } else if (this.isReceive) {
            this.serialQty = row.get('receivedQty')?.value || 0;
        } else {
            this.serialQty = row.get('requestedQty')?.value || 0;
        }
        if (!this.serialQty || this.serialQty < 1) {
            this.utilityService.showWarn(this.t('errorMessages.enterValidQty', 'Enter a valid Qty first.'));
            return;
        }
        this.serialRowIndex = rowIndex;
        const serials = row.get('serialNo')?.value || [];
        this.initialSerials = Array.isArray(serials) ? serials.map((s: any) => String(s)) : [];
        this.serialDialogVisible = true;
    }

    saveSerials(serials: string[]) {
        if (this.serialRowIndex !== null) {
            this.lines.at(this.serialRowIndex).patchValue({ serialNo: serials });
        }
        this.closeSerialDialog();
    }

    // Close dialog - reset state
    closeSerialDialog() {
        this.serialDialogVisible = false;
        this.serialRowIndex = null;
        this.serialQty = 0;
        this.initialSerials = [];
    }
}




