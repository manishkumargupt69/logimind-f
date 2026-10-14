import { Component, ChangeDetectionStrategy, ChangeDetectorRef, OnInit, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

// PrimeNG 19 Modules
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TextareaModule } from 'primeng/textarea';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { DatePickerModule } from 'primeng/datepicker';
import { ChipsModule } from 'primeng/chips';
import { TooltipModule } from 'primeng/tooltip';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ConfirmationService } from 'primeng/api';

import { StandardTempService, StandardTempRecord } from '../standard-temp.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';

export interface DynamicPayloadField {
  key: string;
  label: string;
  type: 'string' | 'boolean' | 'datetime' | 'array' | 'nested-array' | 'nested-object';
  value: any;
  originalValue: any;
  isModified: boolean;
  items?: DynamicPayloadField[][];
  subFields?: DynamicPayloadField[];
}

@Component({
  selector: 'app-standard-temp-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ConfirmationService],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    TextareaModule,
    ToggleSwitchModule,
    DatePickerModule,
    ChipsModule,
    TooltipModule,
    CardModule,
    TagModule,
    ConfirmDialogModule,
  ],
  templateUrl: './standard-temp-form.component.html',
  styleUrl: './standard-temp-form.component.scss'
})
export class StandardTempFormComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly standardTempService = inject(StandardTempService);
  private readonly utilityService = inject(UtilityService);
  private readonly translationService = inject(TranslationService);
  private readonly confirmationService = inject(ConfirmationService);
  private readonly cdr = inject(ChangeDetectorRef);

  private readonly destroy$ = new Subject<void>();
  readonly t = this.translationService.translate.bind(this.translationService);

  recordId: string = '';
  record: StandardTempRecord | null = null;
  isLoading = false;
  isSubmitting = false;

  fields: DynamicPayloadField[] = [];
  isJsonMode = false;
  rawJsonString = '';
  jsonParseError: string | null = null;
  copiedId = false;

  get filteredFields(): DynamicPayloadField[] {
    return this.fields;
  }

  get primitiveFields(): DynamicPayloadField[] {
    return this.fields.filter(f => f.type !== 'nested-array' && f.type !== 'nested-object');
  }

  get nestedFields(): DynamicPayloadField[] {
    return this.fields.filter(f => f.type === 'nested-array' || f.type === 'nested-object');
  }

  get modifiedFieldsCount(): number {
    let count = 0;
    this.fields.forEach(f => {
      if (f.type === 'nested-array') {
        (f.items || []).forEach(row => {
          row.forEach(sub => {
            if (sub.isModified) count++;
          });
        });
        if (f.isModified && count === 0) count++;
      } else if (f.type === 'nested-object') {
        (f.subFields || []).forEach(sub => {
          if (sub.isModified) count++;
        });
        if (f.isModified && count === 0) count++;
      } else if (f.isModified) {
        count++;
      }
    });
    return count;
  }

  get isStatusFailed(): boolean {
    const st = this.record?.status?.toUpperCase();
    return st === 'FAILED' || !!this.record?.errorMessage;
  }

  ngOnInit(): void {
    const navState = this.router.getCurrentNavigation()?.extras?.state || history.state;
    const initialRecord = navState?.['recordData'] || null;

    // Listen to paramMap for /operations/standard-temp/:id
    this.route.paramMap.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const id = params.get('id') || this.route.snapshot.queryParams['id'] || initialRecord?.id || '';
      if (id) {
        this.recordId = id;
        if (initialRecord && initialRecord.id === id) {
          // Pre-populate overview immediately to avoid flicker while API finishes
          this.initializeRecord(initialRecord);
        }
        // Always call details API to populate authoritative data from the backend
        this.loadRecordDetail(id);
      }
    });

    // Fallback if accessed via query param /operations/standard-temp?id=...
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const queryId = params['id'];
      if (queryId && queryId !== this.recordId) {
        this.recordId = queryId;
        this.loadRecordDetail(queryId);
      }
    });
  }

  loadRecordDetail(id: string): void {
    this.isLoading = true;
    this.cdr.markForCheck();

    this.standardTempService
      .getStandardTempDetail(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.isLoading = false;
          const data = res?.data?.data?.[0] || res?.data?.data || (Array.isArray(res?.data) ? res.data[0] : res?.data) || res;
          this.initializeRecord(data);
          this.cdr.markForCheck();
        },
        error: (err: any) => {
          this.isLoading = false;
          this.utilityService.showError(err?.error?.message || this.t('errorMessages.failedToLoadData', 'Failed to load record details'));
          this.cdr.markForCheck();
        }
      });
  }

  isExcludedPayloadKey(key: string): boolean {
    if (!key) return true;
    const lower = key.toLowerCase();

    // Exactly 'id' or '_id'
    if (lower === 'id' || lower === '_id') return true;

    // Standard non-id English words that end in 'id'
    const nonIdWords = ['paid', 'valid', 'liquid', 'solid', 'rapid', 'hybrid', 'grid', 'acid', 'void', 'mid'];
    if (nonIdWords.includes(lower)) return false;

    // Ends with 'Id' or '_id' or 'id' (e.g. branchId, clientId, companyId, createdById, tripId, vehicleId)
    if (key.endsWith('Id') || lower.endsWith('_id') || lower.endsWith('id')) return true;

    // Prefixed with id followed by uppercase or underscore (e.g. id_user, idType)
    if (/^id[A-Z_]/i.test(key) || /_id_/i.test(key)) return true;

    // Metadata audit fields that shouldn't be part of the request payload
    if (lower === 'createdby' || lower === 'createdbyrole' || lower === 'updatedby') return true;

    return false;
  }

  filterPayloadExclusions(raw: any): any {
    if (raw === null || raw === undefined) return raw;
    if (Array.isArray(raw)) {
      return raw.map(item => this.filterPayloadExclusions(item));
    }
    if (typeof raw === 'object' && !(raw instanceof Date)) {
      const clean: Record<string, any> = {};
      Object.keys(raw).forEach(key => {
        if (!this.isExcludedPayloadKey(key)) {
          clean[key] = this.filterPayloadExclusions(raw[key]);
        }
      });
      return clean;
    }
    return raw;
  }

  initializeRecord(record: any): void {
    this.record = record;
    const rawPayload = record?.payload || {};
    const sanitizedPayload = this.filterPayloadExclusions(rawPayload);
    this.buildDynamicFields(sanitizedPayload);
    this.rawJsonString = JSON.stringify(sanitizedPayload, null, 2);
    this.cdr.markForCheck();
  }

  buildDynamicFields(payload: Record<string, any>): void {
    if (!payload || typeof payload !== 'object') {
      this.fields = [];
      return;
    }

    this.fields = Object.keys(payload)
      .filter(key => !this.isExcludedPayloadKey(key))
      .map(key => this.createDynamicField(key, payload[key]));
  }

  createDynamicField(key: string, val: any): DynamicPayloadField {
    const type = this.detectFieldType(key, val);

    if (type === 'nested-array') {
      const rawRows: any[] = Array.isArray(val) ? val : [];
      const items: DynamicPayloadField[][] = rawRows.map(rowObj => {
        if (!rowObj || typeof rowObj !== 'object') return [];
        return Object.keys(rowObj)
          .filter(subKey => !this.isExcludedPayloadKey(subKey))
          .map(subKey => this.createDynamicField(subKey, rowObj[subKey]));
      });

      return {
        key,
        label: this.formatFieldLabel(key),
        type: 'nested-array',
        value: val,
        originalValue: structuredClone ? structuredClone(val) : JSON.parse(JSON.stringify(val ?? null)),
        isModified: false,
        items
      };
    }

    if (type === 'nested-object') {
      const subFields: DynamicPayloadField[] = Object.keys(val || {})
        .filter(subKey => !this.isExcludedPayloadKey(subKey))
        .map(subKey => this.createDynamicField(subKey, val[subKey]));

      return {
        key,
        label: this.formatFieldLabel(key),
        type: 'nested-object',
        value: val,
        originalValue: structuredClone ? structuredClone(val) : JSON.parse(JSON.stringify(val ?? null)),
        isModified: false,
        subFields
      };
    }

    return {
      key,
      label: this.formatFieldLabel(key),
      type,
      value: this.normalizeValueForEdit(val, type),
      originalValue: structuredClone ? structuredClone(val) : JSON.parse(JSON.stringify(val ?? null)),
      isModified: false
    };
  }

  detectFieldType(key: string, value: any): DynamicPayloadField['type'] {
    // 1. Array detection
    if (Array.isArray(value)) {
      // Check if it's an array of objects
      if (value.length > 0 && typeof value[0] === 'object' && value[0] !== null && !Array.isArray(value[0])) {
        return 'nested-array';
      }
      return 'array';
    }

    // 2. Single nested object (not Date, not null)
    if (typeof value === 'object' && value !== null && !(value instanceof Date)) {
      return 'nested-object';
    }

    // 3. Boolean detection
    if (typeof value === 'boolean' || value === 'true' || value === 'false') {
      return 'boolean';
    }

    // 4. DateTime detection: check date/time key names or datetime value format
    const isDateKey = /(date|time|edd|rdd|_at)$/i.test(key) || /(datetime|date_time|timestamp)/i.test(key);
    const isDateValue =
      value instanceof Date ||
      (typeof value === 'string' &&
        value.trim().length >= 8 &&
        (/^\d{4}[-/]\d{2}[-/]\d{2}/.test(value.trim()) || /^\d{2}[-/]\d{2}[-/]\d{4}/.test(value.trim())) &&
        !isNaN(Date.parse(value.replace(' ', 'T'))));

    if (isDateKey || isDateValue) {
      return 'datetime';
    }

    // 5. String default for everything else
    return 'string';
  }

  formatFieldLabel(key: string): string {
    if (!key) return '';
    const knownLabels: Record<string, string> = {
      gboNo: 'GBO Number',
      edd: 'Estimated Delivery Date (EDD)',
      rdd: 'Required Delivery Date (RDD)',
      loadWeightUom: 'Load Weight UOM',
      customerPRRef: 'Customer PR Ref',
      isHazordous: 'Is Hazardous',
      dropByConsignor: 'Drop by Consignor',
      pickupByConsignee: 'Pickup by Consignee',
      riskCoverName: 'Risk Cover Name',
      riskCoverAmount: 'Risk Cover Amount',
      billingPartyCode: 'Billing Party Code',
      bookingBranchCode: 'Booking Branch Code',
      bookingBranchName: 'Booking Branch Name',
      servingBranchCode: 'Serving Branch Code',
      servingBranchName: 'Serving Branch Name',
      deliveryBranchCode: 'Delivery Branch Code',
      deliveryBranchName: 'Delivery Branch Name',
      vehicleTypeName: 'Vehicle Type Name',
      serviceNetworkName: 'Service Network Name',
      transportServiceName: 'Transport Service Name',
      subServiceNames: 'Sub Service Names',
      gsrnDetails: 'GSRN Details',
      cgst: 'CGST',
      sgst: 'SGST',
      igst: 'IGST',
      make: 'Make',
      amount: 'Amount',
      gsrnQty: 'GSRN Quantity',
      gsrnUom: 'GSRN UOM',
      gsrnRate: 'GSRN Rate',
      itemName: 'Item Name',
      serialNo: 'Serial Numbers',
      invStatus: 'Inventory Status',
      itemStatus: 'Item Status',
      amountWithoutTax: 'Amount Without Tax'
    };

    if (knownLabels[key]) return knownLabels[key];

    // Convert camelCase or snake_case to Title Case
    return key
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  getItemDisplayTitle(row: DynamicPayloadField[], index: number): string {
    if (!row || row.length === 0) return `Item #${index + 1}`;
    const nameField = row.find(f =>
      ['itemname', 'name', 'item_name', 'make', 'code', 'title', 'description'].includes(f.key.toLowerCase())
    );
    if (nameField && nameField.value) {
      return `#${index + 1} — ${nameField.value}`;
    }
    return `Item #${index + 1}`;
  }

  addNestedArrayItem(parentField: DynamicPayloadField): void {
    if (!parentField.items) {
      parentField.items = [];
    }

    let newRow: DynamicPayloadField[] = [];
    if (parentField.items.length > 0) {
      // Clone structure from first item with cleared values
      const template = parentField.items[0];
      newRow = template.map(f => {
        let emptyVal: any = '';
        if (f.type === 'boolean') emptyVal = false;
        else if (f.type === 'array') emptyVal = [];
        else if (f.type === 'datetime') emptyVal = null;
        else if (typeof f.originalValue === 'number') emptyVal = 0;

        return {
          key: f.key,
          label: f.label,
          type: f.type,
          value: emptyVal,
          originalValue: null,
          isModified: true
        };
      });
    }

    parentField.items.push(newRow);
    parentField.isModified = true;
    this.cdr.markForCheck();
  }

  duplicateNestedArrayItem(parentField: DynamicPayloadField, index: number): void {
    if (!parentField.items || !parentField.items[index]) return;
    const sourceRow = parentField.items[index];
    const clonedRow: DynamicPayloadField[] = sourceRow.map(f => ({
      key: f.key,
      label: f.label,
      type: f.type,
      value: Array.isArray(f.value) ? [...f.value] : f.value,
      originalValue: null,
      isModified: true
    }));

    parentField.items.splice(index + 1, 0, clonedRow);
    parentField.isModified = true;
    this.cdr.markForCheck();
  }

  removeNestedArrayItem(parentField: DynamicPayloadField, index: number): void {
    if (!parentField.items || index < 0 || index >= parentField.items.length) return;
    parentField.items.splice(index, 1);
    parentField.isModified = true;
    this.cdr.markForCheck();
  }

  normalizeValueForEdit(value: any, type: DynamicPayloadField['type']): any {
    if (type === 'boolean') {
      return value === true || value === 'true';
    }
    if (type === 'datetime') {
      if (!value) return null;
      if (value instanceof Date) return value;
      const strVal = typeof value === 'string' ? value.replace(' ', 'T') : String(value);
      const parsed = new Date(strVal);
      return !isNaN(parsed.getTime()) ? parsed : value;
    }
    if (type === 'array') {
      if (Array.isArray(value)) {
        return [...value];
      }
      if (typeof value === 'string' && value.trim()) {
        return value.split(',').map((s: string) => s.trim()).filter(Boolean);
      }
      return value ? [String(value)] : [];
    }
    return value !== null && value !== undefined ? String(value) : '';
  }

  formatDateToBackend(dateVal: any): string {
    if (!dateVal) return '';
    if (typeof dateVal === 'string') return dateVal;
    if (dateVal instanceof Date && !isNaN(dateVal.getTime())) {
      const pad = (n: number) => (n < 10 ? '0' + n : String(n));
      const year = dateVal.getFullYear();
      const month = pad(dateVal.getMonth() + 1);
      const day = pad(dateVal.getDate());
      const hours = pad(dateVal.getHours());
      const minutes = pad(dateVal.getMinutes());
      const seconds = pad(dateVal.getSeconds());
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
    }
    return String(dateVal);
  }

  onFieldChange(field: DynamicPayloadField): void {
    if (field.type === 'datetime') {
      const currentFormatted = this.formatDateToBackend(field.value);
      const originalFormatted = this.formatDateToBackend(field.originalValue);
      field.isModified = currentFormatted !== originalFormatted;
    } else {
      const currentSerialized = JSON.stringify(field.value);
      const originalSerialized = JSON.stringify(field.originalValue);
      field.isModified = currentSerialized !== originalSerialized;
    }
    this.cdr.markForCheck();
  }

  onSubFieldChange(parentField: DynamicPayloadField, subField: DynamicPayloadField): void {
    if (subField.type === 'datetime') {
      const currentFormatted = this.formatDateToBackend(subField.value);
      const originalFormatted = this.formatDateToBackend(subField.originalValue);
      subField.isModified = currentFormatted !== originalFormatted;
    } else {
      const currentSerialized = JSON.stringify(subField.value);
      const originalSerialized = JSON.stringify(subField.originalValue);
      subField.isModified = currentSerialized !== originalSerialized;
    }

    let hasMod = false;
    if (parentField.type === 'nested-array') {
      hasMod = (parentField.items || []).some(row => row.some(s => s.isModified));
    } else if (parentField.type === 'nested-object') {
      hasMod = (parentField.subFields || []).some(s => s.isModified);
    }
    parentField.isModified = hasMod;
    this.cdr.markForCheck();
  }

  toggleJsonMode(): void {
    if (!this.isJsonMode) {
      // Switching into JSON mode: update rawJsonString from fields
      const payloadObj = this.buildPayloadFromFields();
      this.rawJsonString = JSON.stringify(payloadObj, null, 2);
      this.jsonParseError = null;
      this.isJsonMode = true;
    } else {
      // Switching from JSON mode back to Form fields: validate JSON first
      try {
        const parsed = JSON.parse(this.rawJsonString);
        this.jsonParseError = null;
        this.buildDynamicFields(parsed);
        this.isJsonMode = false;
      } catch (err: any) {
        this.jsonParseError = `Invalid JSON: ${err.message}`;
        this.utilityService.showError('Please fix JSON formatting errors before switching view.');
        return;
      }
    }
    this.cdr.markForCheck();
  }

  onRawJsonChange(value: string): void {
    this.rawJsonString = value;
    try {
      JSON.parse(value);
      this.jsonParseError = null;
    } catch (err: any) {
      this.jsonParseError = `Syntax Error: ${err.message}`;
    }
    this.cdr.markForCheck();
  }

  resetChanges(): void {
    this.confirmationService.confirm({
      header: this.t('dialogs.discardChanges', 'Discard Changes'),
      message: this.t('dialogs.discardChangesConfirm', 'Are you sure you want to discard your edits and restore the original payload?'),
      icon: 'pi pi-exclamation-triangle',
      accept: () => {
        if (this.record?.payload) {
          const sanitizedOriginal = this.filterPayloadExclusions(this.record.payload);
          this.buildDynamicFields(sanitizedOriginal);
          this.rawJsonString = JSON.stringify(sanitizedOriginal, null, 2);
          this.jsonParseError = null;
          this.cdr.markForCheck();
          this.utilityService.showInfo(this.t('info.formReset', 'Changes have been reset.'));
        }
      }
    });
  }

  buildPayloadFromFields(): Record<string, any> {
    const payload: Record<string, any> = {};

    this.fields.forEach(field => {
      payload[field.key] = this.extractFieldValue(field);
    });

    return payload;
  }

  extractFieldValue(field: DynamicPayloadField): any {
    if (field.type === 'boolean') {
      return Boolean(field.value);
    }
    if (field.type === 'datetime') {
      return this.formatDateToBackend(field.value);
    }
    if (field.type === 'array') {
      if (Array.isArray(field.value)) {
        return field.value.map((v: any) => String(v).trim()).filter(Boolean);
      }
      if (typeof field.value === 'string') {
        return field.value.split(',').map((v: string) => v.trim()).filter(Boolean);
      }
      return field.value ? [field.value] : [];
    }
    if (field.type === 'nested-array') {
      return (field.items || []).map(row => {
        const rowObj: Record<string, any> = {};
        row.forEach(sub => {
          rowObj[sub.key] = this.extractFieldValue(sub);
        });
        return rowObj;
      });
    }
    if (field.type === 'nested-object') {
      const obj: Record<string, any> = {};
      (field.subFields || []).forEach(sub => {
        obj[sub.key] = this.extractFieldValue(sub);
      });
      return obj;
    }

    // Preserve number type if the original value was numeric or if it's a valid number input
    if (typeof field.originalValue === 'number' && field.value !== '' && field.value !== null && !isNaN(Number(field.value))) {
      return Number(field.value);
    }

    return field.value !== null && field.value !== undefined ? field.value : '';
  }

  onResubmit(): void {
    if (!this.recordId) {
      this.utilityService.showError(this.t('errorMessages.missingRecordId', 'Missing Record ID for resubmission.'));
      return;
    }

    let finalPayload: any;

    if (this.isJsonMode) {
      try {
        finalPayload = JSON.parse(this.rawJsonString);
      } catch (err: any) {
        this.utilityService.showError(this.t('errorMessages.invalidJson', `Invalid JSON: ${err.message}`));
        return;
      }
    } else {
      finalPayload = this.buildPayloadFromFields();
    }

    this.confirmationService.confirm({
      header: this.t('dialogs.confirmResubmit', 'Confirm Resubmit'),
      message: this.t('dialogs.confirmResubmitMessage', 'Are you sure you want to resubmit this payload for processing?'),
      icon: 'pi pi-question-circle',
      accept: () => {
        this.executeResubmit(finalPayload);
      }
    });
  }

  private executeResubmit(payload: any): void {
    const cleanPayload = this.filterPayloadExclusions(payload);
    this.isSubmitting = true;
    this.cdr.markForCheck();

    this.standardTempService
      .resubmitStandardTemp(this.recordId, cleanPayload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.isSubmitting = false;
          this.utilityService.showSuccess(res?.message || this.t('info.payloadResubmittedSuccess', 'Payload resubmitted successfully'));

          // Once resubmitted, navigate back to the list page
          this.goBack();
        },
        error: (err: any) => {
          this.isSubmitting = false;
          const msg = err?.error?.message || err?.message || 'Failed to resubmit payload';
          this.utilityService.showError(msg);

          if (this.record) {
            this.record.status = 'FAILED';
            this.record.errorMessage = msg;
          }
          this.cdr.markForCheck();
        }
      });
  }

  copyRecordId(): void {
    if (!this.recordId) return;
    navigator.clipboard?.writeText(this.recordId).then(() => {
      this.copiedId = true;
      this.cdr.markForCheck();
      setTimeout(() => {
        this.copiedId = false;
        this.cdr.markForCheck();
      }, 2000);
    });
  }

  goBack(): void {
    this.router.navigate(['/standard/standard-temp']);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
