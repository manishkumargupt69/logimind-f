import { Output, EventEmitter, inject } from '@angular/core';

import { Component, Input, OnInit } from '@angular/core';
import { DropdownModule } from 'primeng/dropdown';
import { CalendarModule } from 'primeng/calendar';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CommonModule } from '@angular/common';
import { TextareaModule } from 'primeng/textarea';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environment/environment';
import { ItemService } from '../item.service';
import { OrgService } from '../../org/org.service';
import { NetworkService } from '../../network/network.service';
import { MasterService } from '../../master.service';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
    selector: 'app-stock-transfer-form',
    standalone: true,
    imports: [CommonModule, FormsModule, DropdownModule, CalendarModule, InputTextModule, InputNumberModule, TextareaModule],
    templateUrl: './stock-transfer-form.component.html',
    styleUrls: ['./stock-transfer-form.component.scss']

})

export class StockTransferFormComponent implements OnInit {
    // Helper to create an empty tabular row with all select fields set to ''
    getEmptyTabularRow(): any {
        const row: any = {};
        const columns = this.fields.find(f => f.name === 'lines')?.config?.tabular?.columns || [];
        for (const col of columns) {
            if (col.type === 'select') {
                row[col.name] = '';
            }
        }
        return row;
    }

    // Add new tabular row with placeholders
    addTabularRow() {
        if (!this.model.lines) this.model.lines = [];
        this.model.lines.push(this.getEmptyTabularRow());
    }
    @Output() close = new EventEmitter<void>();
    private utilityService = inject(UtilityService);

    onCancel() {
        this.close.emit();
    }
    // Static config for fields and tabular columns
    fields: any[] = [
        { name: 'fromLocationId', label: 'From Location', config: { type: 'select', validations: { required: true }, optionLabel: 'branchName', optionValue: 'id' }, placeholder: 'Select from location' },
        { name: 'toLocationId', label: 'To Location', config: { type: 'select', validations: { required: true }, optionLabel: 'branchName', optionValue: 'id' }, placeholder: 'Select to location' },
        { name: 'statusId', label: 'Status', config: { type: 'select', validations: { required: true }, optionLabel: 'codeValue', optionValue: 'id' }, placeholder: 'Select status' },
        { name: 'stockTransferDate', label: 'Stock Transfer Date', config: { type: 'date', validations: { required: true } }, placeholder: 'Select date' },
        { name: 'dispatchDate', label: 'Dispatch Date', config: { type: 'date' }, placeholder: 'Select date' },
        { name: 'receiveDate', label: 'Receive Date', config: { type: 'date' }, placeholder: 'Select date' },
        { name: 'reason', label: 'Reason', config: { type: 'text', validations: { required: true } }, placeholder: 'Enter reason for transfer' },
        { name: 'remarks', label: 'Remarks', config: { type: 'text' }, placeholder: 'Enter any remarks' },
        {
            name: 'lines',
            label: 'Transfer Items',
            config: {
                type: 'tabular',
                tabular: {
                    columns: [
                        { name: 'itemId', label: 'Item Code', type: 'select', placeholder: 'Select item code', optionLabel: 'itemCode', optionValue: 'id' },
                        { name: 'itemGroupId', label: 'Item Group', type: 'select', placeholder: 'Select item group', optionLabel: 'itemGroupCode', optionValue: 'id' },
                        { name: 'itemSubGroupId', label: 'Item Sub Group', type: 'select', placeholder: 'Select item sub group', optionLabel: 'itemSubGroupName', optionValue: 'id' },
                        { name: 'requestedQty', label: 'Requested Quantity', type: 'number', placeholder: 'Enter requested quantity' },
                        { name: 'dispatchedQty', label: 'Dispatched Quantity', type: 'number', placeholder: 'Enter dispatched quantity' },
                        { name: 'receivedQty', label: 'Received Quantity', type: 'number', placeholder: 'Enter received quantity' },
                        { name: 'uomId', label: 'Unit of Measure', type: 'select', placeholder: 'Select UOM', optionLabel: 'codeValue', optionValue: 'id' },
                        { name: 'stockStatusId', label: 'Stock Status', type: 'select', placeholder: 'Select stock status', optionLabel: 'codeValue', optionValue: 'id' },
                        { name: 'remarks', label: 'Remarks', type: 'text', placeholder: 'Enter remarks' }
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
        itemGroupId: [],
        itemSubGroupId: [],
        uomId: [],
        stockStatusId: []
    };

    loading = true;
    @Input() model: any = {};
    @Input() mode: 'add' | 'edit' | 'dispatch' | 'receive' = 'add';

    constructor(
        private http: HttpClient,
        private itemService: ItemService,
        private orgService: OrgService,
        private networkService: NetworkService,
        private masterService: MasterService,
    ) { }

    async ngOnInit() {
        this.loading = true;
        // Ensure tabular lines array is always initialized with one empty row, select fields set to ''
        if (!this.model.lines || !this.model.lines.length) this.model.lines = [this.getEmptyTabularRow()];
        // Load From/To Location

        this.networkService.getLocation({ page: 1, limit: 100 }).subscribe(res => {
            const locations = (res?.data?.data || []);
            this.optionsMap['fromLocationId'] = locations;
            this.optionsMap['toLocationId'] = locations;
        });

        // Load Status

        this.masterService.getOptions('quick/search-generalCode', { filters: { codeType: 'Status' } }).subscribe(res => {
            this.optionsMap['statusId'] = res?.data?.data || [];
        });

        // Load Item Code

        this.itemService.getItem({ page: 1, limit: 100 }).subscribe(res => {
            this.optionsMap['itemId'] = res?.data?.data || [];
        });

        // Load Item Group

        this.orgService.getItemGroup({ page: 1, limit: 100 }).subscribe(res => {
            this.optionsMap['itemGroupId'] = res?.data?.data || [];
        });

        // Load Item Sub Group

        this.orgService.getItemSubGroup({ page: 1, limit: 100 }).subscribe(res => {
            this.optionsMap['itemSubGroupId'] = res?.data?.data || [];
        });

        // Load UOM

        this.masterService.getOptions('quick/search-generalCode', { filters: { codeType: 'UOM' } }).subscribe(res => {
            this.optionsMap['uomId'] = res?.data?.data || [];
        });

        // Load Stock Status

        this.masterService.getOptions('quick/search-generalCode', { filters: { codeType: 'StockStatus' } }).subscribe(res => {
            this.optionsMap['stockStatusId'] = res?.data?.data || [];
        });

        // Wait a short time for all requests (or use forkJoin for strictness)
        setTimeout(() => { this.loading = false; }, 600);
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



    getOptionLabel(field: any, option: any) {
        // For static, just return a label property or name
        return option.label || option.name || option.itemGroupName || option.itemSubGroupName || option.uomName || option.statusName || option.stockStatusName || option.id;
    }
    getOptionValue(field: any, option: any) {
        // For static, just return id
        return option.id;
    }

    onSubmit(form: any) {
        if (form.valid) {
            // Remove empty tabular rows
            const lines = Array.isArray(this.model.lines)
                ? this.model.lines.filter((row: Record<string, any>) => Object.values(row).some(v => v !== undefined && v !== null && v !== ''))
                : [];
            // Format dates to ISO-8601
            const formatDate = (date: any) => {
                if (!date) return null;
                const d = new Date(date);
                return isNaN(d.getTime()) ? date : d.toISOString();
            };
            // Build payload with only allowed fields for backend
            const {
                fromLocation,
                toLocation,
                status,
                stockTransferDate,
                dispatchDate,
                receiveDate,
                reason,
                remarks,
                clientId,
                createdByRole,
                createdById,
                createdBy,
                createdAt,
                updateBy,
                updateAt,
                id,
                stnNo
            } = this.model;
            const isUpdate = !!id;
            let linesPayload: any = lines;
            if (isUpdate) {
                linesPayload = lines && lines.length > 0 ? { update: lines } : undefined;
            }
            const payload: any = {
                stnNo,
                fromLocationId: fromLocation?.id || this.model.fromLocationId,
                toLocationId: toLocation?.id || this.model.toLocationId,
                statusId: status?.id || this.model.statusId,
                stockTransferDate: formatDate(stockTransferDate),
                dispatchDate: formatDate(dispatchDate),
                receiveDate: formatDate(receiveDate),
                reason,
                remarks,
                lines: linesPayload
            };
            const endpoint = isUpdate
                ? `${environment.baseUrl}internalStockTransfer/update-internalStockTransfer/${payload.id}`
                : `${environment.baseUrl}internalStockTransfer/add-internalStockTransfer`;
            const req = isUpdate
                ? this.http.put(endpoint, payload)
                : this.http.post(endpoint, payload);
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
