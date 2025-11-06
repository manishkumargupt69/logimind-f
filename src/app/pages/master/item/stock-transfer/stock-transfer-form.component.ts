

import { Output, EventEmitter, inject } from '@angular/core';
import { ConfirmationService } from 'primeng/api';
import { Component, Input, OnInit } from '@angular/core';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CommonModule } from '@angular/common';
import { TextareaModule } from 'primeng/textarea';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, FormControl, Validators, FormArray, ValidatorFn, AbstractControl } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { ItemService } from '../item.service';
import { OrgService } from '../../org/org.service';
import { NetworkService } from '../../network/network.service';
import { MasterService } from '../../master.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { UtilityService } from '@/layout/service/utility.service';
import { ActivatedRoute } from '@angular/router';
import { Router } from '@angular/router';
@Component({
    selector: 'app-stock-transfer-form',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, FormsModule, DropdownModule, CalendarModule, InputTextModule, InputNumberModule, TextareaModule, ButtonModule, ConfirmDialogModule],
    templateUrl: './stock-transfer-form.component.html',
    styleUrls: ['./stock-transfer-form.component.scss'],
    providers: [ConfirmationService]
})

export class StockTransferFormComponent implements OnInit {
    ngOnChanges(changes: any) {
        if (changes.mode && changes.mode.currentValue) {
            this.mode = changes.mode.currentValue;
            console.log('STOCK TRANSFER FORM DEBUG: ngOnChanges mode from @Input:', this.mode);
        }
        if (changes.model && changes.model.currentValue) {
            this.model = changes.model.currentValue;
            console.log('STOCK TRANSFER FORM DEBUG: ngOnChanges model from @Input:', this.model);
        }
    }
    ngAfterViewInit() {
        console.log('STOCK FORM DEBUG: mode =', this.mode);
        this.fields.forEach(field => {
            const visible = this.isFieldVisible(field.name);
            console.log('STOCK FORM FIELD:', field.name, 'visible:', visible, 'mode:', this.mode);
        });
    }

    isFieldVisible(fieldName: string): boolean {
        if (this.mode === 'add') {
            return !(fieldName === 'dispatchDate' || fieldName === 'receiveDate');
        }
        if (this.mode === 'dispatch') {
            return (
                fieldName === 'dispatchDate' ||
                fieldName === 'fromLocationId' ||
                fieldName === 'toLocationId' ||
                fieldName === 'statusId' ||
                fieldName === 'stockTransferDate'
            );
        }
        if (this.mode === 'receive') {
            return !(fieldName === 'reason' || fieldName === 'remarks');
        }
        return true;
    }

    constructor(
        private http: HttpClient,
        public itemService: ItemService,
        private orgService: OrgService,
        private networkService: NetworkService,
        private masterService: MasterService,
        private commonFunctionService: CommonFunctionService,
        private fb: FormBuilder,
        private confirmationService: ConfirmationService,
        private route: ActivatedRoute,
        private router: Router,

    ) {
        // Initialize form with empty group; will be built in ngOnInit
        this.form = this.fb.group({});
    }

    confirmSubmit() {
        this.confirmationService.confirm({
            message: 'Are you sure you want to submit?',
            header: 'Confirm Submission',
            icon: 'pi pi-exclamation-triangle',
            accept: () => {
                this.onSubmit(this.form);
            }
        });
    }

    onReset() {
        // Reset the main form
        this.form.reset();
        // Reset tabular rows to a single empty row
        const linesArray = this.form.get('lines') as FormArray;
        while (linesArray.length > 0) {
            linesArray.removeAt(0);
        }
        linesArray.push(this.fb.group(
            this.fields.find(f => f.name === 'lines')?.config?.tabular?.columns.reduce((acc: any, col: any) => {
                acc[col.name] = new FormControl(col.type === 'number' ? null : '');
                return acc;
            }, {})
        ));
        // Reset model to default values
        this.model = {};
        // If you want to keep some default values (like statusId), set them here
        this.form.get('statusId')?.setValue('Created');
        // Mark form as pristine and untouched
        this.form.markAsPristine();
        this.form.markAsUntouched();
    }
    // Helper method for receive date error in template
    hasReceiveDateError(): boolean {
        return this.form.errors && this.form.errors['receiveDateBeforeDispatch'];
    }
    // Helper method for dispatched quantity error in template
    hasDispatchedQtyError(rowIdx: number): boolean {
        return this.form.errors && this.form.errors['dispatchedQtyExceeds'] && this.form.errors['dispatchedQtyExceeds'].includes(rowIdx);
    }
    // Error messages for custom validations (now read from form errors)
    get customErrors(): string[] {
        if (!this.form) return [];
        const errors = this.form.errors;
        if (!errors) return [];
        let result: string[] = [];
        if (errors['dispatchDateBeforeTransfer']) {
            result.push('Dispatch date cannot be before Stock Transfer date.');
        }
        if (errors['receiveDateBeforeDispatch']) {
            result.push('Receive date cannot be before Dispatch date.');
        }
        if (errors['dispatchedQtyExceeds']) {
            for (const idx of errors['dispatchedQtyExceeds']) {
                result.push(`Row ${idx + 1}: Dispatched quantity cannot be more than requested quantity.`);
            }
        }
        return result;
    }
    // Call this method to set the model from backend response
    setModelFromBackend(response: any) {
        this.model = response;
        console.log('DEBUG: this.model.lines after backend assignment:', JSON.stringify(this.model.lines, null, 2));
    }
    // Custom validation error for date logic
    dateValidationError: string = '';
    getUomDisplayValue(row: any): string {
        // row can be a FormGroup, AbstractControl, or plain object
        // Try to get uom from form control first
        let uomObj = row.get && row.get('uom') ? row.get('uom').value : undefined;
        if (uomObj && typeof uomObj === 'object' && uomObj.codeValue) {
            return uomObj.codeValue;
        }
        if (uomObj && typeof uomObj === 'string') {
            return uomObj;
        }
        // Try to get uomId (codeValue)
        let uomId = row.get && row.get('uomId') ? row.get('uomId').value : undefined;
        if (uomId) return uomId;
        // If row is a plain object, check uom and uomId directly
        if (row.uom && typeof row.uom === 'string') {
            return row.uom;
        }
        if (row.uomId && typeof row.uomId === 'string') {
            return row.uomId;
        }
        return '';
    }

    // Centralized API endpoints as a class property
    endpoints = {
        locationSearch: 'location/search',
        quickCode: 'quick/search-generalCode',
        itemSearch: 'item/search',
    };


    // Typeahead filter for all dropdowns (main and tabular)
    onDropdownFilter(fieldOrColName: string, filter: string, rowIdx?: number) {
        let optionLabel = 'codeValue';
        let extraPayload: any = {};
        let endpoint = '';
        // Only call API if filter is empty (show all) or 2+ chars (search)
        if (filter && filter.length > 0 && filter.length < 2) {
            this.optionsMap[fieldOrColName] = [];
            return;
        }
        switch (fieldOrColName) {
            case 'fromLocationId':
            case 'toLocationId':
                // Location dropdowns
                endpoint = `${environment.baseUrl}${this.endpoints.locationSearch}`;
                optionLabel = 'branchName';
                extraPayload = { filters: { branchName: { contains: filter } }, sortBy: 'branchName', sortOrder: 'asc' };
                this.networkService.getLocation({ page: 1, limit: 100, sortBy: 'branchName', sortOrder: 'asc', filters: { branchName: { contains: filter } } }).subscribe((res: any) => {
                    const locations = (res?.data?.data || []);
                    this.optionsMap[fieldOrColName] = locations;
                });
                return;
            case 'statusId':
                endpoint = `${environment.baseUrl}${this.endpoints.quickCode}`;
                extraPayload = { filters: { codeType: 'Status', codeValue: { contains: filter } } };
                break;
            case 'uomId':
                endpoint = `${environment.baseUrl}${this.endpoints.quickCode}`;
                extraPayload = { sortBy: 'codeValue', sortOrder: 'asc', filters: { codeType: 'UOM', codeValue: { contains: filter } } };
                break;
            case 'stockStatusId':
                // Stock Status dropdown (paged, like itemName)
                endpoint = `${environment.baseUrl}${this.endpoints.quickCode}`;
                optionLabel = 'codeValue';
                this.commonFunctionService.typeaheadDropdown(
                    endpoint,
                    filter,
                    optionLabel,
                    { sortBy: 'codeValue', sortOrder: 'asc', filters: { codeType: 'StockStatus', codeValue: { contains: filter } }, page: 1, limit: 100 }
                ).subscribe((res: any) => {
                    this.optionsMap['stockStatusId'] = res?.data?.data || [];
                });
                return;
            case 'itemName':
                // Item dropdown (tabular)
                endpoint = `${environment.baseUrl}${this.endpoints.itemSearch}`;
                optionLabel = 'itemName';
                this.itemService.getItem({
                    page: 1,
                    limit: 100,
                    sortBy: 'itemName',
                    sortOrder: 'asc',
                    filters: { itemName: { contains: filter } },
                    include: {
                        itemGroup: { select: { itemGroupName: true } },
                        itemSubGroup: { select: { itemSubGroupName: true } },
                        uom: { select: { codeValue: true } },
                    }
                }).subscribe((res: any) => {
                    this.optionsMap['itemId'] = (res?.data?.data || []).map((item: any) => ({
                        ...item,
                        displayLabel: `${item.itemCode} (${item.itemName})`
                    }));
                });
                return;
            default:
                endpoint = `${environment.baseUrl}${this.endpoints.quickCode}`;
                extraPayload = { filters: { [optionLabel]: { contains: filter } } };
                break;
        }
        this.commonFunctionService.typeaheadDropdown(
            endpoint,
            filter,
            optionLabel,
            extraPayload
        ).subscribe((res: any) => {
            this.optionsMap[fieldOrColName] = res?.data?.data || [];
        });
    }
    form: FormGroup;

    get lines(): FormArray {
        return this.form.get('lines') as FormArray;
    }

    // Add new tabular row with placeholders (Reactive Forms)
    addTabularRow() {
        const incompleteRowIndex = this.getFirstIncompleteTabularRowIndex();
        if (incompleteRowIndex !== -1) {
            this.utilityService.openSnackBar(`Please fill all required fields in row #${incompleteRowIndex + 1} before adding a new one.`, 'error');
            return;
        }
        const tabularField = this.fields.find((f: any) => f.name === 'lines');
        const columns = tabularField?.config?.tabular?.columns || [];
        const newRow = this.getEmptyTabularRow();
        // Prevent duplicate itemName (only if itemName is set)
        if (newRow.itemName) {
            const exists = this.lines.controls.some((ctrl: any) => ctrl.get('itemName')?.value === newRow.itemName);
            if (exists) {
                this.utilityService.openSnackBar('Duplicate item not allowed.', 'error');
                return;
            }
        }
        this.lines.push(this.fb.group(
            columns.reduce((acc: any, col: any) => {
                acc[col.name] = new FormControl(newRow[col.name] || (col.type === 'number' ? null : ''));
                return acc;
            }, {})
        ));
    }

    // Delete tabular row by index (Reactive Forms)
    deleteTabularRow(idx: number) {
        if (this.lines.length > 1) {
            this.lines.removeAt(idx);
        }
    }

    getItemCodeById(itemId: any): string {
        let item = this.optionsMap && this.optionsMap['itemId'] ? this.optionsMap['itemId'].find((itm: any) => itm.id === itemId) : null;
        if (!item && this.optionsMap && this.optionsMap['itemId']) {
            item = this.optionsMap['itemId'].find((itm: any) => itm.itemCode === itemId || itm.code === itemId);
        }
        return item && item.itemCode ? item.itemCode : (item && item.code ? item.code : itemId);
    }
    get submitLabel() {
        return this.mode === 'add' ? 'Add' : 'Submit';
    }

    isFormValidForSubmission(): boolean {
        // this.customErrors = [];
        // Print all required fields and their values
        console.log('--- Required Fields Check ---');
        for (const field of this.fields) {
            if (field.config?.validations?.required && field.config.type !== 'tabular') {
                const value = this.model[field.name];
                console.log(`Field: ${field.name}, Value:`, value);
            }
        }
        // Print required tabular fields for each row
        const tabularFieldRequired = this.fields.find(f => f.config?.type === 'tabular');
        let rows: any[] = [];
        if (tabularFieldRequired) {
            // Use form.getRawValue() for tabular rows so disabled fields are included
            const rawForm = this.form.getRawValue();
            rows = Array.isArray(rawForm[tabularFieldRequired.name]) ? rawForm[tabularFieldRequired.name] : [];
            rows.forEach((row: any, idx: number) => {
                const itemId = row['itemId'];
                const requestedQty = row['requestedQty'];
                const dispatchedQty = row['dispatchedQty'];
                const receivedQty = row['receivedQty'];
                const stockStatusId = row['stockStatusId'];
                console.log(`Row ${idx} - itemId:`, itemId, 'requestedQty:', requestedQty, 'dispatchedQty:', dispatchedQty, 'receivedQty:', receivedQty, 'stockStatusId:', stockStatusId);
            });
        }
        console.log('--- End Required Fields Check ---');


        // ...existing validation logic...
        // Custom: Dispatch date must not be before stock transfer date
        const stockTransferDate = this.form.get('stockTransferDate')?.value;
        const dispatchDate = this.form.get('dispatchDate')?.value;
        if (dispatchDate && stockTransferDate && new Date(dispatchDate) < new Date(stockTransferDate)) {
            this.customErrors.push('Dispatch date cannot be before Stock Transfer date.');
            return false;
        }

        // Custom: Dispatched quantity must not be more than requested quantity
        const tabularFieldCustom = this.fields.find(f => f.config?.type === 'tabular');
        let customRows: any[] = [];
        let receivedQtyExceeds: number[] = [];
        if (tabularFieldCustom) {
            customRows = Array.isArray(this.form.value[tabularFieldCustom.name]) ? this.form.value[tabularFieldCustom.name] : [];
            customRows.forEach((row: any, idx: number) => {
                const requestedQty = row['requestedQty'];
                const dispatchedQty = row['dispatchedQty'];
                const receivedQty = row['receivedQty'];
                // Dispatched quantity check
                if (dispatchedQty !== undefined && requestedQty !== undefined && dispatchedQty > requestedQty) {
                    this.customErrors.push(`Row ${idx + 1}: Dispatched quantity cannot be more than requested quantity.`);
                }
                // Received quantity check (only in receive mode)
                if (this.mode === 'receive' && receivedQty !== undefined && dispatchedQty !== undefined && receivedQty > dispatchedQty) {
                    receivedQtyExceeds.push(idx);
                }
            });
            if (this.customErrors.length > 0) {
                return false;
            }
            if (receivedQtyExceeds.length > 0) {
                this.form.setErrors({ ...(this.form.errors || {}), receivedQtyExceeds });
                return false;
            }
        }


        // Validate fromLocationId and toLocationId are not the same
        if (this.model.fromLocationId && this.model.toLocationId && this.model.fromLocationId === this.model.toLocationId) {
            console.log('isFormValidForSubmission() result: false (fromLocationId and toLocationId are the same)');
            return false;
        }
        // Check tabular rows: only require relevant quantity field based on mode
        if (tabularFieldRequired) {
            for (const row of rows) {
                const itemId = row['itemId'];
                const requestedQty = row['requestedQty'];
                const dispatchedQty = row['dispatchedQty'];
                const receivedQty = row['receivedQty'];
                const stockStatusId = row['stockStatusId'];
                const itemIdFilled = itemId !== undefined && itemId !== null && itemId !== '';
                let qtyFilled = true;
                let stockStatusFilled = stockStatusId !== undefined && stockStatusId !== null && stockStatusId !== '';
                let qtyNotZero = true;
                if (this.mode === 'add') {
                    qtyFilled = requestedQty !== undefined && requestedQty !== null && requestedQty !== '';
                    qtyNotZero = requestedQty !== 0;
                } else if (this.mode === 'dispatch') {
                    qtyFilled = dispatchedQty !== undefined && dispatchedQty !== null && dispatchedQty !== '';
                    qtyNotZero = dispatchedQty !== 0;
                } else if (this.mode === 'receive') {
                    qtyFilled = receivedQty !== undefined && receivedQty !== null && receivedQty !== '';
                    qtyNotZero = receivedQty !== 0;
                }
                if (!itemIdFilled || !qtyFilled || !stockStatusFilled || !qtyNotZero) {
                    console.log('isFormValidForSubmission() result: false (tabular row missing required field)');
                    return false;
                }
            }
        }
        console.log('isFormValidForSubmission() result: true');
        return true;
        // Print all required fields and their values
        console.log('--- Required Fields Check ---');
        for (const field of this.fields) {
            if (field.config?.validations?.required && field.config.type !== 'tabular') {
                const value = this.model[field.name];
                console.log(`Field: ${field.name}, Value:`, value);
            }
        }

        // Debug: print itemName for each row
        const tabularFieldDebug = this.fields.find(f => f.config?.type === 'tabular');
        if (tabularFieldDebug) {
            const rowsDebug: any[] = Array.isArray(this.model[tabularFieldDebug.name]) ? this.model[tabularFieldDebug.name] : [];
            rowsDebug.forEach((row: any, idx: number) => {
                console.log(`Row ${idx} itemName:`, row['itemName']);
            });
        }
        // Debug: print form and model state
        console.log('Form valid:', this.form.valid);
        console.log('Form errors:', this.form.errors);
        console.log('Model:', this.model);
        console.log('Form value:', this.form.value);
        console.log('Date validation error:', this.dateValidationError);
        if (!this.form.valid) {
            console.log('Submit disabled because form is invalid.');
        }
        if (this.form.errors) {
            console.log('Form group errors:', this.form.errors);
        }
        if (this.dateValidationError) {
            console.log('Submit disabled because of date validation error:', this.dateValidationError);
        }
        // Check all main form fields with required validation
        for (const field of this.fields) {
            if (field.config?.validations?.required && field.config.type !== 'tabular') {
                const value = this.model[field.name];
                if (value === undefined || value === null || value === '') {
                    return false;
                }
            }
        }
        // Validate fromLocationId and toLocationId are not the same
        if (this.model.fromLocationId && this.model.toLocationId && this.model.fromLocationId === this.model.toLocationId) {
            return false;
        }
        // Check tabular rows: only require relevant quantity field based on mode
        const tabularField = this.fields.find(f => f.config?.type === 'tabular');
        if (tabularField) {
            const rows = Array.isArray(this.model[tabularField.name]) ? this.model[tabularField.name] : [];
            for (const row of rows) {
                // Accept itemId as the required field for validation
                const itemId = row['itemId'];
                const requestedQty = row['requestedQty'];
                const dispatchedQty = row['dispatchedQty'];
                const receivedQty = row['receivedQty'];
                const stockStatusId = row['stockStatusId'];
                const itemIdFilled = itemId !== undefined && itemId !== null && itemId !== '';
                let qtyFilled = true;
                let stockStatusFilled = stockStatusId !== undefined && stockStatusId !== null && stockStatusId !== '';
                let qtyNotZero = true;
                if (this.mode === 'add') {
                    qtyFilled = requestedQty !== undefined && requestedQty !== null && requestedQty !== '';
                    qtyNotZero = requestedQty !== 0;
                } else if (this.mode === 'dispatch') {
                    qtyFilled = dispatchedQty !== undefined && dispatchedQty !== null && dispatchedQty !== '';
                    qtyNotZero = dispatchedQty !== 0;
                } else if (this.mode === 'receive') {
                    qtyFilled = receivedQty !== undefined && receivedQty !== null && receivedQty !== '';
                    qtyNotZero = receivedQty !== 0;
                }
                if (!itemIdFilled || !qtyFilled || !stockStatusFilled || !qtyNotZero) {
                    return false;
                }
            }
        }
        return true;
    }

    // Helper to show custom errors in template
    // Helper methods for error display
    hasReceivedQtyError(rowIdx: number): boolean {
        return this.form.errors && this.form.errors['receivedQtyExceeds'] && this.form.errors['receivedQtyExceeds'].includes(rowIdx);
    }
    get hasCustomErrors(): boolean {
        return this.customErrors.length > 0;
    }
    // Helper to create an empty tabular row with all select fields set to ''
    getEmptyTabularRow(): any {
        const row: any = {};
        const columns = this.fields.find(f => f.name === 'lines')?.config?.tabular?.columns || [];
        for (const col of columns) {
            if (col.type === 'select') {
                row[col.name] = '';
            }
            // Ensure quantity fields are null by default
            if (col.name === 'requestedQty' || col.name === 'dispatchedQty' || col.name === 'receivedQty') {
                row[col.name] = null;
            }
        }
        return row;
    }

    @Output() close = new EventEmitter<void>();
    private utilityService = inject(UtilityService);

    onCancel() {
        this.router.navigate(['/master/item/stock-transfer']);
    }
    // Static config for fields and tabular columns
    fields: any[] = [
        { name: 'fromLocationId', label: 'From Location', config: { type: 'select', validations: { required: true }, optionLabel: (item: any) => `${item.branchCode} (${item.branchName})`, optionValue: 'id' }, placeholder: 'Select from location' },
        { name: 'toLocationId', label: 'To Location', config: { type: 'select', validations: { required: true }, optionLabel: (item: any) => `${item.branchCode} (${item.branchName})`, optionValue: 'id' }, placeholder: 'Select to location' },
        { name: 'statusId', label: 'Status', config: { type: 'text', validations: { required: true }, editable: false }, placeholder: 'Enter status' },
        { name: 'stockTransferDate', label: 'Stock Transfer Date', config: { type: 'date', validations: { required: true } }, placeholder: 'Select date' },
        { name: 'dispatchDate', label: 'Dispatch Date *', config: { type: 'date' }, placeholder: 'Select date' },
        { name: 'receiveDate', label: 'Receive Date', config: { type: 'date' }, placeholder: 'Select date' },
        { name: 'reason', label: 'Reason', config: { type: 'text', validations: { required: false } }, placeholder: 'Enter reason for transfer' },
        { name: 'remarks', label: 'Remarks', config: { type: 'text' }, placeholder: 'Enter any remarks' },
        {
            name: 'lines',
            label: 'Transfer Items',
            config: {
                type: 'tabular',
                tabular: {
                    columns: [
                        { name: 'itemName', label: 'Item Name', type: 'select', placeholder: 'Select item name', optionLabel: 'displayLabel', optionValue: 'id' },
                        { name: 'itemId', label: 'Item Code', type: 'text', placeholder: 'Select item code' },
                        { name: 'itemGroupName', label: 'Item Group', type: 'text', placeholder: 'Select item group' },
                        { name: 'itemSubGroupName', label: 'Item Sub Group', type: 'text', placeholder: 'Select item sub group' },
                        { name: 'requestedQty', label: 'Requested Quantity', type: 'number', placeholder: 'Enter requested quantity', validations: { min: 0, required: true } },
                        { name: 'dispatchedQty', label: 'Dispatched Quantity', type: 'number', placeholder: 'Enter dispatched quantity', validations: { min: 0, required: true } },
                        { name: 'receivedQty', label: 'Received Quantity', type: 'number', placeholder: 'Enter received quantity', validations: { min: 0, required: true } },
                        { name: 'uomId', label: 'Unit of Measure', type: 'select', placeholder: 'Select UOM', optionLabel: 'codeValue', optionValue: 'codeValue' },
                        { name: 'stockStatusId', label: 'Stock Status', type: 'select', placeholder: 'Select stock status', optionLabel: 'codeValue', optionValue: 'id' },
                        { name: 'button', label: 'Button', type: 'button' }
                    ]
                }
            }
        }
    ];

    // Static options for dropdowns (replace with API calls if needed)
    optionsMap: { [key: string]: any[] } = {
        fromLocationId: [],
        toLocationId: [],
        statusId: [],
        itemId: [],
        itemGroupName: [],
        itemSubGroupName: [],
        uomId: [],
        stockStatusId: []
    };

    loading = true;
    @Input() model: any;
    @Input() mode!: 'add' | 'edit' | 'dispatch' | 'receive';

    // Duplicate constructor removed. Only the constructor at the top of the class remains.

    async ngOnInit() {
        // Only log the mode, never overwrite it
        console.log('STOCK TRANSFER FORM DEBUG: ngOnInit mode:', this.mode);
        console.log('STOCK TRANSFER FORM DEBUG: ngOnInit mode:', this.mode);
        console.log('STOCK TRANSFER FORM DEBUG: ngOnInit fields:', this.fields);
        console.log('DEBUG: ngOnInit called, setting up valueChanges subscription');
        if (!this.model) {
            this.model = {};
        }
        if (!this.model.lines) {
            this.model.lines = [];
        }
        // Add custom validator to the form after building it
        const customValidator: ValidatorFn = (control: AbstractControl) => {
            const errors: any = {};
            const stockTransferDate = control.get('stockTransferDate')?.value;
            const dispatchDate = control.get('dispatchDate')?.value;
            const receiveDate = control.get('receiveDate')?.value;

            // Helper to compare only date part (ignoring time)
            function toYMD(date: any): string | null {
                if (!date) return null;
                const d = new Date(date);
                if (isNaN(d.getTime())) return null;
                // Pad month and day to two digits
                const month = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${d.getFullYear()}-${month}-${day}`;
            }

            const stockYMD = toYMD(stockTransferDate);
            const dispatchYMD = toYMD(dispatchDate);
            const receiveYMD = toYMD(receiveDate);

            if (dispatchYMD && stockYMD && dispatchYMD < stockYMD) {
                errors['dispatchDateBeforeTransfer'] = true;
            }
            if (receiveYMD && dispatchYMD && receiveYMD < dispatchYMD) {
                errors['receiveDateBeforeDispatch'] = true;
            }
            // Dispatched quantity must not be more than requested quantity
            const lines = control.get('lines')?.value || [];
            const exceededRows: number[] = [];
            lines.forEach((row: any, idx: number) => {
                const requestedQty = row['requestedQty'];
                const dispatchedQty = row['dispatchedQty'];
                if (dispatchedQty !== undefined && requestedQty !== undefined && dispatchedQty > requestedQty) {
                    exceededRows.push(idx);
                }
            });
            if (exceededRows.length > 0) {
                errors['dispatchedQtyExceeds'] = exceededRows;
            }
            return Object.keys(errors).length > 0 ? errors : null;
        };
        // ...existing code...
        // Debug: print lines before building the form
        console.log('DEBUG: this.model.lines before form build:', JSON.stringify(this.model.lines, null, 2));
        // Preprocess lines: ensure every row has itemId set from itemId, itemCode, or code
        if (Array.isArray(this.model.lines)) {
            this.model.lines = this.model.lines.map((row: any) => {
                if (!row.itemId && (row.itemCode || row.code)) {
                    return { ...row, itemId: row.itemCode || row.code };
                }
                return row;
            });
        }
        // Patch itemId into form controls for each row in dispatch mode
        if (this.mode === 'dispatch' && Array.isArray(this.model.lines)) {
            const linesArray = this.form.get('lines') as FormArray;
            for (let i = 0; i < this.model.lines.length; i++) {
                const row = this.model.lines[i];
                if (row.itemId && linesArray && linesArray.at(i) && linesArray.at(i).get('itemId')) {
                    linesArray.at(i).get('itemId')?.setValue(row.itemId, { emitEvent: false });
                }
            }
        }
        // Patch stockStatusId into form controls for each row in receive/dispatch mode
        if ((this.mode === 'receive' || this.mode === 'dispatch') && Array.isArray(this.model.lines)) {
            const linesArray = this.form.get('lines') as FormArray;
            for (let i = 0; i < this.model.lines.length; i++) {
                const row = this.model.lines[i];
                if (row.stockStatusId && linesArray && linesArray.at(i) && linesArray.at(i).get('stockStatusId')) {
                    linesArray.at(i).get('stockStatusId')?.setValue(row.stockStatusId, { emitEvent: false });
                }
            }
        }
        // Patch itemId into form controls for each row in receive mode
        if (this.mode === 'receive' && Array.isArray(this.model.lines)) {
            const linesArray = this.form.get('lines') as FormArray;
            for (let i = 0; i < this.model.lines.length; i++) {
                const row = this.model.lines[i];
                if (row.itemId && linesArray && linesArray.at(i) && linesArray.at(i).get('itemId')) {
                    linesArray.at(i).get('itemId')?.setValue(row.itemId, { emitEvent: false });
                }
            }
        }
        // ...existing code to build and set up the form...

        // Add custom date validation AFTER form is fully built and validators are set
        this.form.valueChanges.subscribe(() => {
            this.dateValidationError = '';
            const stockTransferDateRaw = this.form.get('stockTransferDate')?.value;
            const dispatchDateRaw = this.form.get('dispatchDate')?.value;
            const receiveDateRaw = this.form.get('receiveDate')?.value;
            const stockTransferDate = stockTransferDateRaw ? new Date(stockTransferDateRaw) : null;
            const dispatchDate = dispatchDateRaw ? new Date(dispatchDateRaw) : null;
            const receiveDate = receiveDateRaw ? new Date(receiveDateRaw) : null;
            console.log('DEBUG: stockTransferDateRaw:', stockTransferDateRaw, 'Parsed:', stockTransferDate);
            console.log('DEBUG: dispatchDateRaw:', dispatchDateRaw, 'Parsed:', dispatchDate);
            console.log('DEBUG: receiveDateRaw:', receiveDateRaw, 'Parsed:', receiveDate);
            if (dispatchDate && stockTransferDate && dispatchDate < stockTransferDate) {
                this.dateValidationError = 'Dispatch date cannot be before Stock Transfer date.';
                this.form.setErrors({ date: true });
            } else if (receiveDate && dispatchDate && receiveDate < dispatchDate) {
                this.dateValidationError = 'Receive date cannot be before Dispatch date.';
                this.form.setErrors({ date: true });
            } else {
                this.form.setErrors(null);
            }
        });
        // Build form controls for all main fields (non-tabular)
        const group: any = {};
        for (const field of this.fields) {
            if (field.config.type !== 'tabular') {
                let defaultValue = (this.model && this.model[field.name] !== undefined && this.model[field.name] !== null) ? this.model[field.name] : '';
                if (field.name === 'statusId') {
                    defaultValue = 'Created';
                }
                let isDisabled = false;
                if (this.mode === 'dispatch' && field.name === 'stockTransferDate') {
                    isDisabled = true;
                }
                if (this.mode === 'receive' && (field.name === 'stockTransferDate' || field.name === 'dispatchDate')) {
                    isDisabled = true;
                }
                group[field.name] = new FormControl({ value: defaultValue, disabled: isDisabled }, field.config?.validations?.required ? Validators.required : undefined);
            }
        }
        // Tabular/lines as FormArray of FormGroups
        const tabularField = this.fields.find((f: any) => f.name === 'lines');
        const columns = tabularField?.config?.tabular?.columns || [];
        const initialRows = Array.isArray(this.model.lines) && this.model.lines.length > 0 ? this.model.lines : [this.getEmptyTabularRow()];
        group['lines'] = this.fb.array(
            initialRows.map((row: any) => {
                // Always set uomId from uom string if present and uomId is not set
                if ((!row.uomId || row.uomId === '') && row.uom && typeof row.uom === 'string') {
                    row.uomId = row.uom;
                }
                // Ensure itemId is always the UUID from the model (never fallback to code)
                let itemIdValue = row.itemId || '';
                // Always set itemName form control value in dispatch/receive mode
                let itemNameValue = row.itemName;
                if ((this.mode === 'dispatch' || this.mode === 'receive') && !itemNameValue && itemIdValue) {
                    // Try to find the item by itemId in optionsMap['itemId']
                    const foundItem = this.optionsMap['itemId']?.find((itm: any) => itm.id === itemIdValue);
                    if (foundItem) {
                        itemNameValue = foundItem.id;
                    } else {
                        itemNameValue = itemIdValue;
                    }
                }
                let uomIdValue = '';
                if (row.uom && typeof row.uom === 'object' && row.uom.codeValue) {
                    uomIdValue = row.uom.codeValue;
                } else if (row.uomId) {
                    uomIdValue = row.uomId;
                } else if (row.uom && typeof row.uom === 'string') {
                    uomIdValue = row.uom;
                }
                // Always include id and istnId as hidden controls
                const groupRow = this.fb.group({
                    id: new FormControl(row.id || ''),
                    istnId: new FormControl(row.istnId || ''),
                    ...columns.reduce((acc: any, col: any) => {
                        if (col.name === 'uomId') {
                            acc[col.name] = new FormControl({ value: uomIdValue, disabled: false });
                        } else if (col.name === 'itemName') {
                            acc[col.name] = new FormControl({ value: itemNameValue || '', disabled: (this.mode === 'dispatch' || this.mode === 'receive') });
                        } else if (col.name === 'itemId') {
                            // Never disable itemId so its value is always included in the form value
                            acc[col.name] = new FormControl({ value: itemIdValue, disabled: false });
                        } else if (col.name === 'receivedQty') {
                            acc[col.name] = new FormControl({ value: row[col.name] || null, disabled: (this.mode === 'dispatch') });
                        } else if (col.name === 'stockStatusId') {
                            acc[col.name] = new FormControl({ value: row[col.name] || '', disabled: (this.mode === 'dispatch' || this.mode === 'receive') });
                        } else {
                            acc[col.name] = new FormControl(row[col.name] !== undefined ? row[col.name] : (col.type === 'number' ? null : ''));
                        }
                        return acc;
                    }, {})
                });
                // Patch the form control immediately for uomId
                if (uomIdValue && groupRow.get('uomId')) {
                    groupRow.get('uomId')?.setValue(uomIdValue, { emitEvent: false });
                }
                // Patch the form control immediately for itemName
                if (itemNameValue && groupRow.get('itemName')) {
                    groupRow.get('itemName')?.setValue(itemNameValue, { emitEvent: false });
                }
                // Patch the form control immediately for itemId
                if (itemIdValue && groupRow.get('itemId')) {
                    groupRow.get('itemId')?.setValue(itemIdValue, { emitEvent: false });
                }
                // Patch the form control immediately for stockStatusId
                if ((this.mode === 'dispatch' || this.mode === 'receive') && groupRow.get('stockStatusId')) {
                    // Set the value explicitly before disabling to ensure it is present
                    const stockStatusValue = row['stockStatusId'] || '';
                    groupRow.get('stockStatusId')?.setValue(stockStatusValue, { emitEvent: false });
                    groupRow.get('stockStatusId')?.disable({ emitEvent: false });
                }
                return groupRow;
            })
        );
        this.form = this.fb.group(group);
        this.form.setValidators(customValidator);
        this.form.updateValueAndValidity();

        // Keep model in sync with form
        this.form.valueChanges.subscribe(val => {
            this.model = { ...this.model, ...val };
        });
        // Debug UOM mapping for tabular rows
        if ((this.mode === 'dispatch' || this.mode === 'receive') && Array.isArray(this.model.lines)) {
            const waitForUomOptions = () => {
                if (this.optionsMap['uomId'] && this.optionsMap['uomId'].length) {
                    const linesArray = this.form.get('lines') as FormArray;
                    for (let i = 0; i < this.model.lines.length; i++) {
                        const row = this.model.lines[i];
                        let found = undefined;
                        if (row.uomId) {
                            found = this.optionsMap['uomId'].find((u: any) => u.id === row.uomId || u.codeValue === row.uomId);
                        } else if (row.uom) {
                            found = this.optionsMap['uomId'].find((u: any) => u.codeValue === row.uom || u.label === row.uom || u.name === row.uom);
                        }
                        if (found) {
                            row.uomId = found.codeValue;
                            // Patch the FormArray control as well
                            if (linesArray && linesArray.at(i) && linesArray.at(i).get('uomId')) {
                                linesArray.at(i).get('uomId')?.setValue(found.codeValue, { emitEvent: false });
                            }
                        }
                    }
                } else {
                    setTimeout(waitForUomOptions, 100);
                }
            };
            waitForUomOptions();
        }
        // Map UOM id to codeValue for existing tabular rows (dispatch/receive)
        if ((this.mode === 'dispatch' || this.mode === 'receive') && Array.isArray(this.model.lines)) {
            // Wait for UOM options to load before mapping
            const waitForUomOptions = () => {
                if (this.optionsMap['uomId'] && this.optionsMap['uomId'].length) {
                    for (const row of this.model.lines) {
                        if (row.uomId) {
                            const found = this.optionsMap['uomId'].find((u: any) => u.id === row.uomId || u.codeValue === row.uomId);
                            if (found) {
                                row.uomId = found.codeValue;
                            }
                        }
                    }
                } else {
                    setTimeout(waitForUomOptions, 100);
                }
            };
            waitForUomOptions();
        }
        // Ensure statusId is always 'Created' and not editable
        this.model.statusId = 'Created';
        // Ensure statusId is set in the model for display
        this.model.statusId = 'Created';
        // Helper to parse date string to Date object
        const parseToDate = (val: any) => {
            if (!val) return val;
            if (val instanceof Date) return val;
            // Accepts 'YYYY-MM-DD HH:mm:ss' or ISO
            const d = new Date(val);
            if (!isNaN(d.getTime())) return d;
            // Try to parse 'YYYY-MM-DD HH:mm:ss'
            const parts = /^([0-9]{4})-([0-9]{2})-([0-9]{2})[ T]([0-9]{2}):([0-9]{2}):([0-9]{2})$/.exec(val);
            if (parts) {
                return new Date(
                    Number(parts[1]),
                    Number(parts[2]) - 1,
                    Number(parts[3]),
                    Number(parts[4]),
                    Number(parts[5]),
                    Number(parts[6])
                );
            }
            return val;
        };

        const today = new Date();
        // Always prefill stockTransferDate if not set, or convert to Date if present
        if (!this.model.stockTransferDate) {
            this.model.stockTransferDate = today;
        } else {
            this.model.stockTransferDate = parseToDate(this.model.stockTransferDate);
        }

        // For dispatch/receive, prefill with today if visible and not set, or convert to Date if present
        if (this.mode === 'dispatch') {
            if (!this.model.dispatchDate) {
                this.model.dispatchDate = today;
            } else {
                this.model.dispatchDate = parseToDate(this.model.dispatchDate);
            }
            // receiveDate should be null in dispatch mode
            this.model.receiveDate = null;
        } else if (this.mode === 'receive') {
            if (!this.model.receiveDate) {
                this.model.receiveDate = today;
            } else {
                this.model.receiveDate = parseToDate(this.model.receiveDate);
            }
            // Do NOT set dispatchDate to null; preserve its value for display
        } else {
            // In add/edit mode, just convert if present
            if (this.model.dispatchDate) this.model.dispatchDate = parseToDate(this.model.dispatchDate);
            if (this.model.receiveDate) this.model.receiveDate = parseToDate(this.model.receiveDate);
        }
        this.loading = true;
        // Ensure tabular lines array is always initialized with one empty row, select fields set to ''
        if (!this.model.lines || !this.model.lines.length) {
            this.model.lines = [this.getEmptyTabularRow()];
        } else {
            // If lines exist, ensure dispatchedQty and receivedQty are null if 0
            this.model.lines = this.model.lines.map((row: any) => {
                if (row.dispatchedQty === 0) row.dispatchedQty = null;
                if (row.receivedQty === 0) row.receivedQty = null;
                return row;
            });
        }
        // Patch the form with updated model values to ensure prefill works for stockTransferDate and UOM
        if (this.form && this.form.patchValue) {
            this.form.patchValue(this.model);
            this.form.updateValueAndValidity();
        }
        // Load From/To Location
        this.networkService.getLocation({ page: 1, limit: 100, sortBy: 'branchName', sortOrder: 'asc' }).subscribe(res => {
            const locations = (res?.data?.data || []);
            this.optionsMap['fromLocationId'] = locations;
            this.optionsMap['toLocationId'] = locations;
        });
        // Load Status (using CommonFunctionService typeaheadDropdown)
        this.commonFunctionService.typeaheadDropdown(
            `${environment.baseUrl}quick/search-generalCode`,
            '',
            'codeValue',
            { filters: { codeType: 'Status' } }
        ).subscribe((res: any) => {
            this.optionsMap['statusId'] = res?.data?.data || [];
        });
        // Load Item Code with group and subgroup
        this.itemService.getItem({
            page: 1,
            limit: 100,
            sortBy: 'itemCode',
            sortOrder: 'asc',
            include: {
                itemGroup: { select: { itemGroupName: true } },
                itemSubGroup: { select: { itemSubGroupName: true } },
                uom: { select: { codeValue: true } },
            }
        }).subscribe(res => {
            this.optionsMap['itemId'] = (res?.data?.data || []).map((item: any) => ({
                ...item,
                displayLabel: `${item.itemCode} (${item.itemName})`
            }));

        });
        // Load Item Group
        this.orgService.getItemGroup({ page: 1, limit: 100 }).subscribe(res => {
            this.optionsMap['itemGroupName'] = res?.data?.data || [];
        });
        // Load Item Sub Group
        this.orgService.getItemSubGroup({ page: 1, limit: 100 }).subscribe(res => {
            this.optionsMap['itemSubGroupName'] = res?.data?.data || [];
        });
        // Load UOM (using CommonFunctionService typeaheadDropdown)
        this.commonFunctionService.typeaheadDropdown(
            `${environment.baseUrl}quick/search-generalCode`,
            '',
            'codeValue',
            { sortBy: 'codeValue', sortOrder: 'asc', filters: { codeType: 'UOM' } }
        ).subscribe((res: any) => {
            this.optionsMap['uomId'] = res?.data?.data || [];
            // After UOM options are loaded, re-map UOM for lines and patch both the model and the form controls
            if ((this.mode === 'dispatch' || this.mode === 'receive') && Array.isArray(this.model.lines)) {
                const linesArray = this.form.get('lines') as FormArray;
                for (let i = 0; i < this.model.lines.length; i++) {
                    const row = this.model.lines[i];
                    let found = undefined;
                    if (row.uomId) {
                        found = this.optionsMap['uomId'].find((u: any) => u.id === row.uomId || u.codeValue === row.uomId);
                    } else if (row.uom) {
                        found = this.optionsMap['uomId'].find((u: any) => u.codeValue === row.uom || u.label === row.uom || u.name === row.uom);
                    }
                    if (found) {
                        row.uomId = found.codeValue;
                        // Patch the FormArray control as well
                        if (linesArray && linesArray.at(i) && linesArray.at(i).get('uomId')) {
                            linesArray.at(i).get('uomId')?.setValue(found.codeValue, { emitEvent: false });
                        }
                    }
                }
                if (this.form && this.form.patchValue) {
                    this.form.patchValue(this.model);
                }
            }
        });
        // Load Stock Status (paged, like itemName)
        this.commonFunctionService.typeaheadDropdown(
            `${environment.baseUrl}quick/search-generalCode`,
            '',
            'codeValue',
            { sortBy: 'codeValue', sortOrder: 'asc', filters: { codeType: 'StockStatus' }, page: 1, limit: 100 }
        ).subscribe((res: any) => {
            this.optionsMap['stockStatusId'] = res?.data?.data || [];
        });
        // Wait a short time for all requests (or use forkJoin for strictness)
        setTimeout(() => { this.loading = false; }, 600);
    }

    // When user selects an item (by name or code), autofill itemId, itemName, itemGroupId, and itemSubGroupId in the row (Reactive Forms)
    onItemSelect(row: any, selectedId: any, by: 'itemName' | 'itemId' = 'itemId') {
        const formRow = row as FormGroup;
        // Prevent duplicate itemName selection
        const duplicate = this.lines.controls.some((r: any) => r !== formRow && r.get('itemName')?.value === selectedId);
        if (duplicate) {
            this.utilityService.openSnackBar('Duplicate item not allowed.', 'error');
            formRow.get('itemName')?.setValue('');
            return;
        }
        const selectedItem = this.optionsMap['itemId']?.find((item: any) => item.id === selectedId);
        if (selectedItem) {
            formRow.patchValue({
                itemId: selectedItem.itemCode || selectedItem.code || selectedItem.id,
                itemName: selectedItem.id, // keep dropdown binding in sync
                itemGroupName: selectedItem.itemGroupName || selectedItem.itemGroup?.itemGroupName || selectedItem.itemGroupCode || selectedItem.itemGroup?.itemGroupCode || selectedItem.itemGroupId || selectedItem.itemGroup?.id,
                itemSubGroupName: selectedItem.itemSubGroupName || selectedItem.itemSubGroup?.itemSubGroupName || selectedItem.itemSubGroupId || selectedItem.itemSubGroup?.id,
                uomId: selectedItem.uom?.codeValue || selectedItem.uomId || selectedItem.uom || ''
            });
        }
    }

    isTabularRowFilled(row: any, columns: any[]): boolean {
        if (!row) return false;
        for (const col of columns) {
            if (col.type === 'select' || col.type === 'text' || col.type === 'number') {
                if (row[col.name] !== undefined && row[col.name] !== null ? (row[col.name] === '' && row[col.name] !== 0) : true) return false;
            }
        }
        return true;
    }

    canAddTabularRow(): boolean {
        // Check all rows for completeness
        const lines = Array.isArray(this.model && this.model.lines) ? this.model.lines : [];
        for (const row of lines) {
            const itemName = row && row['itemName'] !== undefined && row['itemName'] !== null ? row['itemName'] : '';
            const requestedQty = row && row['requestedQty'] !== undefined && row['requestedQty'] !== null ? row['requestedQty'] : '';
            const itemNameFilled = itemName !== '';
            const requestedQtyFilled = requestedQty !== '';
            if ((itemNameFilled || requestedQtyFilled) && !(itemNameFilled && requestedQtyFilled)) {
                return false;
            }
        }
        return true;
    }

    getFirstIncompleteTabularRowIndex(): number {
        const lines = Array.isArray(this.model && this.model.lines) ? this.model.lines : [];
        for (let i = 0; i < lines.length; i++) {
            const row = lines[i];
            const itemName = row && row['itemName'] !== undefined && row['itemName'] !== null ? row['itemName'] : '';
            const requestedQty = row && row['requestedQty'] !== undefined && row['requestedQty'] !== null ? row['requestedQty'] : '';
            const itemNameFilled = itemName !== '';
            const requestedQtyFilled = requestedQty !== '';
            // Block if either field is filled but not both, or both are empty
            if ((itemNameFilled || requestedQtyFilled) && !(itemNameFilled && requestedQtyFilled)) {
                return i;
            }
            if (!itemNameFilled && !requestedQtyFilled) {
                return i;
            }
        }
        return -1;
    }

    getOptionLabel(field: any, option: any) {
        // For static, just return a label property or name
        return option.label || option.name || option.itemGroupName || option.itemSubGroupName || option.uomName || option.statusName || option.stockStatusName || option.id;
    }
    getOptionValue(field: any, option: any) {
        // For static, just return id
        return option.id;
    }

    // Utility to remove undefined, null, or empty string values from an object
    private cleanObject(obj: any): any {
        if (Array.isArray(obj)) {
            return obj.map(this.cleanObject.bind(this)).filter(v => v !== undefined && v !== null && v !== '');
        } else if (obj && typeof obj === 'object') {
            const newObj: any = {};
            for (const key of Object.keys(obj)) {
                const value = this.cleanObject(obj[key]);
                if (value !== undefined && value !== null && value !== '') {
                    newObj[key] = value;
                }
            }
            return newObj;
        }
        return obj;
    }

    onSubmit(form: any) {
        console.log('STOCK TRANSFER FORM DEBUG: onSubmit mode:', this.mode);
        console.log('STOCK TRANSFER FORM DEBUG: onSubmit fields:', this.fields);
        if (form.valid) {
            // Use form.getRawValue() for lines so disabled fields (like stockStatusId) are included
            const rawForm = this.form.getRawValue();
            const lines = Array.isArray(rawForm.lines)
                ? rawForm.lines.filter((row: Record<string, any>) => Object.values(row).some(v => v !== undefined && v !== null && v !== ''))
                : [];

            // Populate itemName in each row using itemId lookup
            lines.forEach((row: any) => {
                if (!row.itemName && row.itemId && this.optionsMap['itemId']) {
                    const found = this.optionsMap['itemId'].find((itm: any) => itm.id === row.itemId || itm.itemCode === row.itemId);
                    if (found) {
                        row.itemName = found.itemName;
                    }
                }
            });

            // Manual validation for required table fields and quantity rules
            let tableError = false;
            let errorMsg = '';
            for (const row of lines) {
                if ((!row.itemName && !row.itemId) || row.requestedQty === undefined || row.requestedQty === null || row.requestedQty === '') {
                    tableError = true;
                    errorMsg = 'Please fill Item Name and Requested Quantity for all rows.';
                    break;
                }
                // Dispatch mode: dispatchedQty cannot be more than requestedQty
                if (this.mode === 'dispatch') {
                    if (row.dispatchedQty > row.requestedQty) {
                        tableError = true;
                        errorMsg = 'Dispatched quantity cannot be more than requested quantity.';
                        break;
                    }
                }
                // Receive mode: receivedQty cannot be more than dispatchedQty
                if (this.mode === 'receive') {
                    if (row.receivedQty > row.dispatchedQty) {
                        tableError = true;
                        errorMsg = 'Received quantity cannot be more than dispatched quantity.';
                        break;
                    }
                }
            }
            if (tableError) {
                this.utilityService.openSnackBar(errorMsg, 'error');
                return;
            }

            // Format dates to ISO-8601
            const formatDate = (date: any) => {
                if (!date) return null;
                const d = new Date(date);
                return isNaN(d.getTime()) ? date : d.toISOString();
            };
            // Transform lines to backend format
            const linesPayload = lines.map((row: any) => {
                // Always resolve itemId as UUID (for both dispatch and receive)
                let itemUuid = row.itemId;
                let itemCode = '';
                let itemGroupName = row.itemGroupName || '';
                let itemSubGroupName = row.itemSubGroupName || '';
                // If itemId is not a UUID, look up by code
                if (typeof itemUuid === 'string' && itemUuid.length <= 10) {
                    const found = this.optionsMap['itemId']?.find((itm: any) => itm.itemCode === itemUuid || itm.code === itemUuid);
                    if (found) {
                        itemUuid = found.id;
                        itemCode = found.itemCode || found.code || '';
                        itemGroupName = found.itemGroup?.itemGroupName || found.itemGroupName || '';
                        itemSubGroupName = found.itemSubGroup?.itemSubGroupName || found.itemSubGroupName || '';
                    }
                } else {
                    const found = this.optionsMap['itemId']?.find((itm: any) => itm.id === itemUuid);
                    if (found) {
                        itemCode = found.itemCode || found.code || '';
                        itemGroupName = found.itemGroup?.itemGroupName || found.itemGroupName || '';
                        itemSubGroupName = found.itemSubGroup?.itemSubGroupName || found.itemSubGroupName || '';
                    }
                }
                const baseLine = {
                    id: row.id,
                    istnId: row.istnId,
                    itemId: itemUuid || '',
                    itemCode: itemCode,
                    itemGroupName: itemGroupName,
                    itemSubGroupName: itemSubGroupName,
                    requestedQty: row.requestedQty,
                    dispatchedQty: row.dispatchedQty,
                    receivedQty: row.receivedQty,
                    stockStatusId: row.stockStatusId,
                    uom: row.uomId, // This will now be codeValue, not id
                    remarks: row.remarks
                };
                return baseLine;
            });
            let payload: any;
            if (this.mode === 'dispatch') {
                payload = {
                    stockStatus: typeof this.model.status === 'object' && this.model.status !== null ? this.model.status.id : this.model.status,
                    dispatchDate: formatDate(this.model.dispatchDate),
                    lines: linesPayload
                };
            } else if (this.mode === 'receive') {
                payload = {
                    receiveDate: formatDate(this.model.receiveDate),
                    lines: linesPayload
                };
            } else {
                // For add/edit mode, include all relevant fields
                payload = {
                    fromLocationId: this.model.fromLocationId,
                    toLocationId: this.model.toLocationId,
                    statusId: this.model.statusId,
                    stockTransferDate: formatDate(this.model.stockTransferDate),
                    dispatchDate: formatDate(this.model.dispatchDate),
                    receiveDate: formatDate(this.model.receiveDate),
                    reason: this.model.reason,
                    remarks: this.model.remarks,
                    clientId: this.model.clientId,
                    createdByRole: this.model.createdByRole,
                    createdById: this.model.createdById,
                    createdBy: this.model.createdBy,
                    createdAt: this.model.createdAt,
                    updateBy: this.model.updateBy,
                    updateAt: this.model.updateAt,
                    id: this.model.id,
                    stnNo: this.model.stnNo,
                    lines: linesPayload
                };
            }
            // Now create cleanedPayload
            const cleanedPayload = this.cleanObject(payload);
            let endpoint: string;
            const isUpdate = !!this.model.id;
            if (this.mode === 'dispatch' && isUpdate) {
                endpoint = `${environment.baseUrl}internalStockTransfer/dispatch-internalStockTransfer/${this.model.id}`;
            } else if (this.mode === 'receive' && isUpdate) {
                endpoint = `${environment.baseUrl}internalStockTransfer/receive-internalStockTransfer/${this.model.id}`;
            } else if (isUpdate) {
                endpoint = `${environment.baseUrl}internalStockTransfer/update-internalStockTransfer/${this.model.id}`;
            } else {
                endpoint = `${environment.baseUrl}internalStockTransfer/add-internalStockTransfer`;
            }
            // Clean the payload before sending
            const req = isUpdate
                ? this.http.put(endpoint, cleanedPayload)
                : this.http.post(endpoint, cleanedPayload);
            req.subscribe({
                next: (res: any) => {
                    this.utilityService.openSnackBar('Stock transfer ' + (isUpdate ? 'updated' : 'added') + ' successfully!', 'success');
                    this.close.emit();
                },
                error: (err: any) => {
                    this.utilityService.openSnackBar('Error: ' + (err?.error?.message || err.message || 'Unknown error'), 'error');
                }
            });
        }
    }

}
