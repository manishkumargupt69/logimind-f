import { Component, OnInit, AfterViewInit, OnDestroy, inject, ChangeDetectorRef, ViewChild, TemplateRef, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, Validators, ReactiveFormsModule, FormsModule, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { ApiClientService } from '@/core/api/api-client.service';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { SortableFilterTableComponent, SortableFilterColumn } from '@/shared/components/sortable-filter-table/sortable-filter-table.component';
import { FleetMaintenanceService } from '../fleet-maintenance.service';
import { UtilityService } from '@/layout/service/utility.service';
import { TranslationService } from '@/core/i18n/translation.service';
import { PRODUCT_MODEL_ENDPOINTS, MASTER_PREVENTIVE, ITEM_SUB_GROUP_ENDPOINTS, ITEM_ENDPOINTS } from '@/apiEndPoint';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { CheckboxModule } from 'primeng/checkbox';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-preventive-schedule-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    LazyDropdownComponent,
    SortableFilterTableComponent,
    ButtonModule,
    InputTextModule,
    CheckboxModule,
    TooltipModule,
    ConfirmDialogModule
  ],
  templateUrl: './preventive-schedule-form.component.html',
  styleUrl: './preventive-schedule-form.component.scss'
})
export class PreventiveScheduleFormComponent implements OnInit, AfterViewInit, OnDestroy {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private apiClient = inject(ApiClientService);
  private utilityService = inject(UtilityService);
  private fleetMaintenanceService = inject(FleetMaintenanceService);
  private cdr = inject(ChangeDetectorRef);
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);

  private destroy$ = new Subject<void>();

  preventiveForm!: FormGroup;
  isEditMode = false;
  viewOnly = false;
  scheduleId: string | null = null;
  returnUrl = '/masterData/fleet-maintenance/preventive-schedule';

  selectedMakeOption: any = null;
  selectedModelOption: any = null;

  // Endpoints
  makeEndpoint = 'oem/search-oem';
  makePayload = { sortBy: 'nameCode', sortOrder: 'asc' };

  modelEndpoint = PRODUCT_MODEL_ENDPOINTS.GET_ALL;

  itemSubGroupEndpoint = ITEM_SUB_GROUP_ENDPOINTS.GET_ALL;
  itemSubGroupPayload: any = {
    page: 0,
    limit: 50,
    sortBy: 'createdAt',
    sortOrder: 'asc',
    select: {
      id: true,
      itemSubGroupName: true,
      nameCode: true,
      itemGroup: {
        select: {
          itemGroupName: true
        }
      }
    },
    filters: {
      itemGroup: {
        itemGroupName: 'Fleet Maintenance'
      }
    }
  };

  // Backwards compatibility alias
  workGroupEndpoint = this.itemSubGroupEndpoint;
  workGroupPayload: any = this.itemSubGroupPayload;

  workItemEndpoint = 'item/search-item';
  workItemPayload: any = {
    page: 1,
    limit: 100,
    sortBy: 'nameCode',
    sortOrder: 'asc',
    select: {
      id: true,
      nameCode: true,
      itemId: true,
      itemSubGroupId: true,
      workSubGroupId: true,
      item: true
    },
    filters: {
      // "itemSubGroupId": "7be8bbda-9c5c-4a4f-992e-6bb5dabcee10"
    }
  };

  // Table Signals & Templates
  readonly detailsTableData = signal<FormGroup[]>([]);

  @ViewChild('lineNoCol', { static: false }) lineNoCol!: TemplateRef<any>;
  @ViewChild('itemSubGroupCol', { static: false }) itemSubGroupCol!: TemplateRef<any>;
  @ViewChild('workGroupCol', { static: false }) workGroupCol!: TemplateRef<any>;
  @ViewChild('workItemCol', { static: false }) workItemCol!: TemplateRef<any>;
  @ViewChild('everyRunKmCol', { static: false }) everyRunKmCol!: TemplateRef<any>;
  @ViewChild('periodDaysCol', { static: false }) periodDaysCol!: TemplateRef<any>;
  @ViewChild('mandatoryCol', { static: false }) mandatoryCol!: TemplateRef<any>;
  @ViewChild('actionCol', { static: false }) actionCol!: TemplateRef<any>;

  cellTemplatesMap: { [key: string]: TemplateRef<any> } = {};

  tableColumns: SortableFilterColumn[] = [
    { key: 'lineNo', header: '#', sortable: false, filterable: false, minWidth: '3.5rem', align: 'center' },
    {
      key: 'itemSubGroupId',
      header: this.t('label.itemSubGroup', 'Item Sub Group'),
      minWidth: '15rem',
      getValue: (row: FormGroup) =>
        row.value.itemSubGroupName ||
        row.value.workGroupName ||
        row.value._selectedItemSubGroupOption?.nameCode ||
        row.value._selectedItemSubGroupOption?.itemSubGroupName ||
        row.value._selectedWorkGroupOption?.nameCode ||
        row.value._selectedWorkGroupOption?.codeValue ||
        ''
    },
    {
      key: 'workItemId',
      header: this.t('label.workItem', 'Work Item'),
      minWidth: '15rem',
      getValue: (row: FormGroup) => row.value.workItemName || row.value._selectedWorkItemOption?.nameCode || ''
    },
    {
      key: 'everyRunKm',
      header: this.t('label.everyRunKm', 'Every Run (KM)'),
      minWidth: '10rem',
      align: 'center',
      getValue: (row: FormGroup) => row.get('everyRunKm')?.value != null ? String(row.get('everyRunKm')?.value) : ''
    },
    {
      key: 'periodDays',
      header: this.t('label.periodDays', 'Period (Days)'),
      minWidth: '10rem',
      align: 'center',
      getValue: (row: FormGroup) => row.get('periodDays')?.value != null ? String(row.get('periodDays')?.value) : ''
    },
    {
      key: 'mandatory',
      header: this.t('label.mandatory', 'Mandatory'),
      minWidth: '7rem',
      align: 'center',
      getValue: (row: FormGroup) => row.get('mandatory')?.value ? this.t('label.yes', 'Yes') : this.t('label.no', 'No')
    }
  ];

  constructor() {
    const nav = this.router.getCurrentNavigation();
    const info = nav?.extras?.info || window.history.state?.info;
    if (info?.viewOnly) {
      this.viewOnly = true;
    }
    if (info?.returnUrl) {
      this.returnUrl = info.returnUrl;
    }

    const initialValue = info?.initialValue || null;
    if (initialValue && initialValue.id) {
      this.isEditMode = true;
      this.scheduleId = initialValue.id;
    }

    this.initForm();
  }

  ngOnInit(): void {
    if (this.isEditMode && this.scheduleId) {
      this.loadScheduleDetails(this.scheduleId);
    } else {
      // Add one default row in Add mode
      this.addDetailRow(null, true);
    }

    this.detailsArray.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.refreshTableData();
      });
  }

  ngAfterViewInit(): void {
    const subGroupTpl = this.itemSubGroupCol || this.workGroupCol;
    this.cellTemplatesMap = {
      lineNo: this.lineNoCol,
      itemSubGroupId: subGroupTpl,
      workGroupId: subGroupTpl,
      workItemId: this.workItemCol,
      everyRunKm: this.everyRunKmCol,
      periodDays: this.periodDaysCol,
      mandatory: this.mandatoryCol
    };
    this.cdr.markForCheck();
  }

  initForm(): void {
    this.preventiveForm = this.fb.group({
      makeId: [null, Validators.required],
      modelId: [null, Validators.required],
      details: this.fb.array([])
    });

    if (this.viewOnly) {
      this.preventiveForm.disable();
    }
  }

  get detailsArray(): FormArray {
    return this.preventiveForm.get('details') as FormArray;
  }

  refreshTableData(): void {
    const activeRows = (this.detailsArray.controls || []) as FormGroup[];
    this.detailsTableData.set([...activeRows]);
    this.cdr.markForCheck();
  }

  createDetailRowGroup(itemData: any = null, isEditing: boolean = false): FormGroup {
    const subGroupId =
      itemData?.itemSubGroupId ||
      itemData?.workGroupId ||
      itemData?.itemSubGroup?.id ||
      itemData?.workGroup?.id ||
      itemData?.workItem?.itemSubGroupId ||
      null;

    const subGroupName =
      itemData?.itemSubGroupName ||
      itemData?.itemSubGroup?.nameCode ||
      itemData?.itemSubGroup?.itemSubGroupName ||
      itemData?.workItem?.itemSubGroup?.nameCode ||
      itemData?.workItem?.itemSubGroup?.itemSubGroupName ||
      itemData?.workGroup?.itemWorkSubGroup?.codeValue ||
      itemData?.workGroup?.description ||
      itemData?.workGroupName ||
      itemData?.workGroupCodeValue ||
      '';

    const selectedSubGroupOption = subGroupId ? {
      id: subGroupId,
      nameCode: subGroupName,
      itemSubGroupName: subGroupName,
      codeValue: subGroupName
    } : null;

    const selectedWorkItemOption = (itemData?.workItem?.id || itemData?.workItemId) ? {
      id: itemData?.workItem?.id || itemData?.workItemId,
      nameCode: itemData?.workItem?.nameCode || itemData?.workItemName || ''
    } : null;

    const group = this.fb.group({
      id: [itemData?.id || null],
      isEditing: [isEditing],
      itemSubGroupId: [subGroupId, Validators.required],
      workGroupId: [subGroupId, Validators.required],
      workItemId: [itemData?.workItemId || itemData?.workItem?.id || null, Validators.required],
      everyRunKm: [itemData?.everyRunKm ?? 0, [Validators.min(0)]],
      periodDays: [itemData?.periodDays ?? 0, [Validators.min(0)]],
      mandatory: [itemData?.mandatory !== undefined ? itemData.mandatory : true],
      itemSubGroupName: [subGroupName],
      workGroupName: [subGroupName],
      workItemName: [itemData?.workItem?.nameCode || itemData?.workItemName || ''],
      _selectedItemSubGroupOption: [selectedSubGroupOption],
      _selectedWorkGroupOption: [selectedSubGroupOption],
      _selectedWorkItemOption: [selectedWorkItemOption]
    }, { validators: [this.kmOrDaysExclusiveValidator] });

    if (this.viewOnly) {
      group.disable();
    }
    return group;
  }

  kmOrDaysExclusiveValidator(group: AbstractControl): ValidationErrors | null {
    const kmVal = group.get('everyRunKm')?.value;
    const daysVal = group.get('periodDays')?.value;

    const km = (kmVal !== null && kmVal !== undefined && kmVal !== '') ? Number(kmVal) : 0;
    const days = (daysVal !== null && daysVal !== undefined && daysVal !== '') ? Number(daysVal) : 0;

    const hasKm = km > 0;
    const hasDays = days > 0;

    if (!hasKm && !hasDays) {
      return { onlyOneRequired: true };
    }

    if (hasKm && hasDays) {
      return { onlyOneAllowed: true };
    }

    return null;
  }

  addDetailRow(itemData: any = null, isEditing: boolean = true): void {
    if (this.viewOnly && !itemData) return;

    const rowGroup = this.createDetailRowGroup(itemData, isEditing);
    this.detailsArray.push(rowGroup);
    this.refreshTableData();
  }

  toggleRowEdit(row: FormGroup, index: number): void {
    if (this.viewOnly) return;

    const currentEditing = row.get('isEditing')?.value;

    if (currentEditing) {
      row.markAllAsTouched();
      if (row.invalid) {
        if (row.errors?.['onlyOneAllowed']) {
          this.utilityService.showWarn(this.t('errorMessages.onlyOneKmOrDaysAllowed', 'Only one of Every Run (KM) or Period (Days) can be specified, not both.'));
        } else if (row.errors?.['onlyOneRequired']) {
          this.utilityService.showWarn(this.t('errorMessages.eitherKmOrDaysRequired', 'Either Every Run (KM) or Period (Days) must be greater than 0.'));
        } else {
          this.utilityService.showWarn(this.t('errorMessages.rowInvalid', 'Please complete all required fields for this detail row.'));
        }
        return;
      }
      row.patchValue({ isEditing: false });
    } else {
      row.patchValue({ isEditing: true });
    }
    this.refreshTableData();
  }

  removeDetailRow(index: number): void {
    if (this.viewOnly) return;
    this.detailsArray.removeAt(index);
    this.refreshTableData();
  }

  // Model Dynamic Payload based on makeId
  getModelPayload(): any {
    const makeId = this.preventiveForm.get('makeId')?.value;
    return {
      sortBy: 'modelName',
      sortOrder: 'asc',
      select: { id: true, makeId: true, modelName: true },
      filters: makeId ? { makeId } : {}
    };
  }

  getRowWorkItemPayload(itemSubGroupId: any): any {
    const id = (typeof itemSubGroupId === 'object' && itemSubGroupId !== null)
      ? itemSubGroupId.id
      : itemSubGroupId;

    return {
      page: 1,
      limit: 100,
      sortBy: 'nameCode',
      sortOrder: 'asc',
      select: {
        id: true,
        nameCode: true,
        itemId: true,
        itemSubGroupId: true,
        workSubGroupId: true,
        item: true
      },
      filters: {
        ...(id ? { itemSubGroupId: id } : {})
      }
    };
  }

  itemSubGroupResponseTransform = (res: any) => {
    const data = res?.data?.data || res?.data || res || [];
    if (Array.isArray(data)) {
      data.forEach((item: any) => {
        item.nameCode = item.nameCode || item.itemSubGroupName || item.itemWorkSubGroup?.codeValue || item.codeValue || '';
        item.codeValue = item.nameCode;
      });
    }
    return data;
  };

  workGroupResponseTransform = this.itemSubGroupResponseTransform;

  onMakeChange(option: any): void {
    this.selectedMakeOption = option;
    this.preventiveForm.patchValue({
      makeId: option ? option.id : null,
      modelId: null
    });
    this.selectedModelOption = null;
    this.cdr.markForCheck();
  }

  onModelChange(option: any): void {
    this.selectedModelOption = option;
    this.preventiveForm.patchValue({
      modelId: option ? option.id : null
    });
    this.cdr.markForCheck();
  }

  onRowItemSubGroupSelect(option: any, row: FormGroup): void {
    const nameCode = option?.nameCode || option?.itemSubGroupName || option?.codeValue || '';
    const id = option ? option.id : null;
    row.patchValue({
      itemSubGroupId: id,
      workGroupId: id,
      itemSubGroupName: nameCode,
      workGroupName: nameCode,
      workItemId: null,
      workItemName: '',
      _selectedItemSubGroupOption: option ? { id, nameCode, itemSubGroupName: nameCode, codeValue: nameCode } : null,
      _selectedWorkGroupOption: option ? { id, nameCode, itemSubGroupName: nameCode, codeValue: nameCode } : null,
      _selectedWorkItemOption: null
    });
    this.cdr.markForCheck();
  }

  onRowWorkGroupSelect(option: any, row: FormGroup): void {
    this.onRowItemSubGroupSelect(option, row);
  }

  onRowWorkItemSelect(option: any, row: FormGroup, index: number): void {
    const workItemId = option ? option.id : null;
    if (workItemId) {
      const isDuplicate = this.detailsArray.controls.some((ctrl, i) => {
        return i !== index && ctrl.get('workItemId')?.value === workItemId;
      });

      if (isDuplicate) {
        this.utilityService.showWarn(this.t('errorMessages.duplicateWorkItem', 'This work item is already added to the schedule details.'));
        row.patchValue({
          workItemId: null,
          workItemName: '',
          _selectedWorkItemOption: null
        });
        this.cdr.markForCheck();
        return;
      }
    }

    const nameCode = option?.nameCode || '';
    row.patchValue({
      workItemId: workItemId,
      workItemName: nameCode,
      _selectedWorkItemOption: option ? { id: option.id, nameCode: nameCode } : null
    });
    this.cdr.markForCheck();
  }

  onKmOrDaysChange(row: FormGroup, field: 'everyRunKm' | 'periodDays'): void {
    row.updateValueAndValidity();
    row.markAllAsTouched();
    this.cdr.markForCheck();
  }

  loadScheduleDetails(id: string): void {
    const detailPayload = {
      include: {
        make: { select: { id: true, nameCode: true } },
        model: { select: { id: true, modelName: true, capacityTon: true } },
        details: {
          select: {
            id: true,
            workGroupId: true,
            workItemId: true,
            everyRunKm: true,
            periodDays: true,
            mandatory: true,
            workItem: true,
            workGroup: {
              select: {
                id: true,
                itemWorkSubGroup: { select: { id: true, codeValue: true } }
              }
            }
          }
        }
      }
    };

    this.apiClient.post<any>(`${MASTER_PREVENTIVE.GET_DETAIL}/${id}`, detailPayload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const data = res?.data?.data || res?.data || res;
          if (data) {
            this.patchFormValues(data);
          }
        },
        error: (err) => {
          this.utilityService.showError(err.error?.message || this.t('errorMessages.errorLoadingPreventiveScheduleDetails', 'Error loading preventive schedule details'));
        }
      });
  }

  patchFormValues(data: any): void {
    if (data.make) {
      this.selectedMakeOption = { id: data.make.id || data.makeId, nameCode: data.make.nameCode };
    }
    if (data.model) {
      this.selectedModelOption = { id: data.model.id || data.modelId, modelName: data.model.modelName };
    }

    this.preventiveForm.patchValue({
      makeId: data.makeId,
      modelId: data.modelId
    });

    this.detailsArray.clear();

    if (data.details && Array.isArray(data.details)) {
      data.details.forEach((item: any) => {
        this.addDetailRow(item, false);
      });
    }

    if (this.viewOnly) {
      this.preventiveForm.disable();
    }
    this.refreshTableData();
  }

  save(): void {
    if (this.preventiveForm.invalid) {
      this.preventiveForm.markAllAsTouched();
      this.detailsArray.controls.forEach((ctrl) => {
        if (ctrl.invalid) {
          ctrl.patchValue({ isEditing: true });
        }
      });
      this.refreshTableData();
      this.utilityService.showError(this.t('errorMessages.formInvalid', 'Please fill all required fields correctly.'));
      return;
    }

    if (this.detailsArray.length === 0) {
      this.utilityService.showWarn(this.t('errorMessages.atLeastOneDetailRequired', 'Please add at least one schedule detail item.'));
      return;
    }

    const formVal = this.preventiveForm.getRawValue();

    const payload: any = {
      makeId: formVal.makeId,
      modelId: formVal.modelId,
      details: formVal.details.map((d: any) => ({
        ...(d.id ? { id: d.id } : {}),
        workGroupId: d.itemSubGroupId || d.workGroupId,
        workItemId: d.workItemId,
        everyRunKm: d.everyRunKm ? Number(d.everyRunKm) : 0,
        periodDays: d.periodDays ? Number(d.periodDays) : 0,
        mandatory: Boolean(d.mandatory)
      }))
    };

    if (this.isEditMode && this.scheduleId) {
      this.fleetMaintenanceService.updatePreventiveSchedule(this.scheduleId, payload).subscribe({
        next: () => {
          this.cancel();
        }
      });
    } else {
      this.fleetMaintenanceService.addPreventiveSchedule(payload).subscribe({
        next: () => {
          this.cancel();
        }
      });
    }
  }

  cancel(): void {
    this.router.navigateByUrl(this.returnUrl);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
