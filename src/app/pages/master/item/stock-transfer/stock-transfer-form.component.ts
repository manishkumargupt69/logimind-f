
import { Output, EventEmitter, inject } from '@angular/core';

import { Component, Input, OnInit } from '@angular/core';
import { DropdownModule } from 'primeng/dropdown';
import { ButtonModule } from 'primeng/button';
import { CalendarModule } from 'primeng/calendar';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CommonModule } from '@angular/common';
import { TextareaModule } from 'primeng/textarea';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, FormControl, Validators, FormArray } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { ItemService } from '../item.service';
import { OrgService } from '../../org/org.service';
import { NetworkService } from '../../network/network.service';
import { MasterService } from '../../master.service';
import { CommonFunctionService } from '@/shared/services/common-function.service';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
    selector: 'app-stock-transfer-form',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, FormsModule, DropdownModule, CalendarModule, InputTextModule, InputNumberModule, TextareaModule, ButtonModule],
    templateUrl: './stock-transfer-form.component.html',
    styleUrls: ['./stock-transfer-form.component.scss']

})

export class StockTransferFormComponent implements OnInit {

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
        let item = this.optionsMap['itemId']?.find((itm: any) => itm.id === itemId);
        if (!item) {
            item = this.optionsMap['itemId']?.find((itm: any) => itm.itemCode === itemId || itm.code === itemId);
        }
        return item?.itemCode || item?.code || itemId;
    }
    get submitLabel() {
        return this.mode === 'add' ? 'Add' : 'Submit';
    }

    isFormValidForSubmission(): boolean {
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
                const itemName = row['itemName'];
                const requestedQty = row['requestedQty'];
                const dispatchedQty = row['dispatchedQty'];
                const receivedQty = row['receivedQty'];
                const stockStatusId = row['stockStatusId'];
                const itemNameFilled = itemName !== undefined && itemName !== null && itemName !== '';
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
                if (!itemNameFilled || !qtyFilled || !stockStatusFilled || !qtyNotZero) {
                    return false;
                }
            }
        }
        return true;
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
        this.close.emit();
    }
    // Static config for fields and tabular columns
    fields: any[] = [
        { name: 'fromLocationId', label: 'From Location', config: { type: 'select', validations: { required: true }, optionLabel: (item: any) => `${item.branchCode} (${item.branchName})`, optionValue: 'id' }, placeholder: 'Select from location' },
        { name: 'toLocationId', label: 'To Location', config: { type: 'select', validations: { required: true }, optionLabel: (item: any) => `${item.branchCode} (${item.branchName})`, optionValue: 'id' }, placeholder: 'Select to location' },
        { name: 'statusId', label: 'Status', config: { type: 'text', validations: { required: true }, editable: false }, placeholder: 'Enter status' },
        { name: 'stockTransferDate', label: 'Stock Transfer Date', config: { type: 'date', validations: { required: true } }, placeholder: 'Select date' },
        { name: 'dispatchDate', label: 'Dispatch Date', config: { type: 'date' }, placeholder: 'Select date' },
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
    @Input() model: any = {};
    @Input() mode: 'add' | 'edit' | 'dispatch' | 'receive' = 'add';

    constructor(
        private http: HttpClient,
        public itemService: ItemService,
        private orgService: OrgService,
        private networkService: NetworkService,
        private masterService: MasterService,
        private commonFunctionService: CommonFunctionService,
        private fb: FormBuilder
    ) {
        // Initialize form with empty group; will be built in ngOnInit
        this.form = this.fb.group({});
    }

    async ngOnInit() {
        // Build form controls for all main fields (non-tabular)
        const group: any = {};
        for (const field of this.fields) {
            if (field.config.type !== 'tabular') {
                let defaultValue = this.model[field.name] || '';
                if (field.name === 'statusId') {
                    defaultValue = 'Created';
                }
                group[field.name] = new FormControl(defaultValue, field.config.validations?.required ? Validators.required : undefined);
            }
        }
        // Tabular/lines as FormArray of FormGroups
        const tabularField = this.fields.find((f: any) => f.name === 'lines');
        const columns = tabularField?.config?.tabular?.columns || [];
        const initialRows = Array.isArray(this.model.lines) && this.model.lines.length > 0 ? this.model.lines : [this.getEmptyTabularRow()];
        group['lines'] = this.fb.array(
            initialRows.map((row: any) => this.fb.group(
                columns.reduce((acc: any, col: any) => {
                    acc[col.name] = new FormControl(row[col.name] || (col.type === 'number' ? null : ''));
                    return acc;
                }, {})
            ))
        );
        this.form = this.fb.group(group);
        // Debug UOM mapping for tabular rows
        if ((this.mode === 'dispatch' || this.mode === 'receive') && Array.isArray(this.model.lines)) {
            const waitForUomOptions = () => {
                if (this.optionsMap['uomId'] && this.optionsMap['uomId'].length) {
                    for (const row of this.model.lines) {
                        let found = undefined;
                        if (row.uomId) {
                            found = this.optionsMap['uomId'].find((u: any) => u.id === row.uomId || u.codeValue === row.uomId);
                        } else if (row.uom) {
                            found = this.optionsMap['uomId'].find((u: any) => u.codeValue === row.uom || u.label === row.uom || u.name === row.uom);
                        }
                        if (found) {
                            row.uomId = found.codeValue;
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
                if (!row[col.name] && row[col.name] !== 0) return false;
            }
        }
        return true;
    }

    canAddTabularRow(): boolean {
        // Check all rows for completeness
        const lines = Array.isArray(this.model.lines) ? this.model.lines : [];
        for (const row of lines) {
            const itemName = row['itemName'];
            const requestedQty = row['requestedQty'];
            const itemNameFilled = itemName !== undefined && itemName !== null && itemName !== '';
            const requestedQtyFilled = requestedQty !== undefined && requestedQty !== null && requestedQty !== '';
            if ((itemNameFilled || requestedQtyFilled) && !(itemNameFilled && requestedQtyFilled)) {
                return false;
            }
        }
        return true;
    }

    getFirstIncompleteTabularRowIndex(): number {
        const lines = Array.isArray(this.model.lines) ? this.model.lines : [];
        for (let i = 0; i < lines.length; i++) {
            const row = lines[i];
            const itemName = row['itemName'];
            const requestedQty = row['requestedQty'];
            const itemNameFilled = itemName !== undefined && itemName !== null && itemName !== '';
            const requestedQtyFilled = requestedQty !== undefined && requestedQty !== null && requestedQty !== '';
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
        if (form.valid) {
            // Remove empty tabular rows
            const lines = Array.isArray(this.model.lines)
                ? this.model.lines.filter((row: Record<string, any>) => Object.values(row).some(v => v !== undefined && v !== null && v !== ''))
                : [];

            // Manual validation for required table fields and quantity rules
            let tableError = false;
            let errorMsg = '';
            for (const row of lines) {
                if (!row.itemName || row.requestedQty === undefined || row.requestedQty === null || row.requestedQty === '') {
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
                const item = this.optionsMap['itemId']?.find((itm: any) => itm.id === row.itemName);
                const baseLine = {
                    itemId: item?.id || row.itemId || '',
                    itemCode: item?.itemCode || item?.code || '',
                    itemGroupName: item?.itemGroup?.itemGroupName || item?.itemGroupName || '',
                    itemSubGroupName: item?.itemSubGroup?.itemSubGroupName || item?.itemSubGroupName || '',
                    requestedQty: row.requestedQty,
                    dispatchedQty: row.dispatchedQty,
                    receivedQty: row.receivedQty,
                    stockStatusId: row.stockStatusId,
                    uom: row.uomId, // This will now be codeValue, not id
                    remarks: row.remarks
                };
                // Only send id and istnId for dispatch and receive
                if (this.mode === 'dispatch' || this.mode === 'receive') {
                    return { ...baseLine, id: row.id, istnId: row.istnId };
                }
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
