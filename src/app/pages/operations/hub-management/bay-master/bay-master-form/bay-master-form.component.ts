import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  inject,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';

import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { DividerModule } from 'primeng/divider';
import { DialogModule } from 'primeng/dialog';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { CheckboxModule } from 'primeng/checkbox';
import { DropdownModule } from 'primeng/dropdown';

import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';
import { TranslationService } from '@/core/i18n/translation.service';
import { UtilityService } from '@/layout/service/utility.service';
import { HubManagementService } from '../../hub.service';
import {
  LOCATION_ENDPOINTS,
  QUICK_CODE_ENDPOINTS,
} from '@/apiEndPoint';

export interface RackConfig {
  id?: string;
  rackName: string;
  seriesType: 'alpha' | 'numeric';
  rowFrom: string | number;
  rowTo: string | number;
  columnFrom: number;
  columnTo: number;
  heightFrom: number;
  heightTo: number;
  isAssigned: boolean;
}

export type CadViewMode = 'front' | 'top' | 'side' | 'isometric';

@Component({
  selector: 'app-bay-master-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ButtonModule,
    InputTextModule,
    InputNumberModule,
    DividerModule,
    DialogModule,
    TableModule,
    TagModule,
    TooltipModule,
    CheckboxModule,
    DropdownModule,
    LazyDropdownComponent,
  ],
  templateUrl: './bay-master-form.component.html',
  styleUrls: ['./bay-master-form.component.scss'],
})
export class BayMasterFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);
  private utilityService = inject(UtilityService);
  private translationService = inject(TranslationService);
  private hubService = inject(HubManagementService);
  readonly t = this.translationService.translate.bind(this.translationService);

  bayForm!: FormGroup;
  rackForm!: FormGroup;

  isReadOnly = false;
  submitting = false;
  loadingDetail = false;
  addEditType: 'Save' | 'Update' = 'Save';
  bayId: string | null = null;
  returnUrl = '/operations/hub-management/bay-master';

  // Selected option holders for Lazy Dropdowns
  selectedHubOption: any = null;
  selectedBayTypeOption: any = null;
  selectedStatusOption: any = null;
  selectedTempRangeOption: any = null;
  selectedRestrictionOption: any = null;

  // API Endpoints
  readonly endpoints = {
    hub: LOCATION_ENDPOINTS.GET_ALL, // Branch API (Hub)
    bayType: QUICK_CODE_ENDPOINTS.GET_ALL,
    status: QUICK_CODE_ENDPOINTS.GET_ALL,
    tempRange: QUICK_CODE_ENDPOINTS.GET_ALL,
    restrictions: QUICK_CODE_ENDPOINTS.GET_ALL,
  };

  // Branch API Payload (Hub)
  readonly hubPayload = {
    sortOrder: 'asc',
    sortBy: 'branchName',
    select: {
      nameCode: true,
      id: true,
    },
    page: 1,
    limit: 10,
  };

  // Branch transform
  branchResponseTransform = (res: any) => {
    const list = res?.data?.data || [];
    return list.map((b: any) => ({
      ...b,
      nameCode: b.nameCode || b.branchCode || b.branchName || b.id,
    }));
  };

  readonly bayTypePayload = {
    filters: { codeType: 'BayType' },
    sortBy: 'codeValue',
    sortOrder: 'asc',
  };

  readonly statusPayload = {
    filters: { codeType: 'BayStatus' },
    sortBy: 'codeValue',
    sortOrder: 'asc',
  };

  readonly tempRangePayload = {
    filters: { codeType: 'TemperatureRange' },
    sortBy: 'codeValue',
    sortOrder: 'asc',
  };

  readonly restrictionsPayload = {
    filters: { codeType: 'BayRestriction' },
    sortBy: 'codeValue',
    sortOrder: 'asc',
  };

  // Racks in Bay State
  racksList: RackConfig[] = [];

  activeRackIndex = 0;
  showRackVisualizer = false;
  showRackDialog = false;
  rackDialogMode: 'add' | 'edit' = 'add';
  editingRackIndex: number | null = null;

  // View mode for rack visualizer
  activeView: CadViewMode = 'front';

  // Options for Dropdowns
  readonly alphabetList = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)); // A-Z
  readonly alphabetOptions = this.alphabetList.map((ch) => ({ label: ch, value: ch }));

  readonly seriesTypeOptions = [
    { label: 'Alphabet (A-Z)', value: 'alpha' },
    { label: 'Numeric (1-99)', value: 'numeric' },
  ];

  private readonly navigationInfo: any;

  constructor() {
    const nav = this.router.getCurrentNavigation();
    this.navigationInfo =
      nav?.extras?.info ||
      window.history.state?.info ||
      {};
  }

  ngOnInit(): void {
    this.buildForm();
    this.buildRackForm();
    this.hydrateFromNavigation();
    this.loadDefaultStatus();
  }

  private loadDefaultStatus(): void {
    if (this.bayId) return;
    this.hubService.getQuickCodes('BayStatus').subscribe({
      next: (res: any) => {
        const list = res?.data?.data || res?.data || [];
        const activeStatus = list.find((s: any) => s.codeValue?.toLowerCase() === 'active') || list[0];
        const statusVal = activeStatus?.codeValue || 'Active';
        this.selectedStatusOption = { id: statusVal, codeValue: statusVal };
        this.bayForm.patchValue({ status: statusVal });
        this.cdr.markForCheck();
      },
      error: () => {
        this.selectedStatusOption = { id: 'Active', codeValue: 'Active' };
        this.bayForm.patchValue({ status: 'Active' });
      },
    });
  }

  private buildForm(): void {
    this.bayForm = this.fb.group({
      bayNumber: [{ value: '', disabled: true }],
      branchId: [null, [Validators.required]],
      typeId: [null, [Validators.required]],
      restrictionId: [null],
      tempRangeId: [null],
      status: ['Active', [Validators.required]],
    });
  }

  private buildRackForm(): void {
    this.rackForm = this.fb.group({
      rackName: ['', [Validators.required]],
      seriesType: ['alpha', [Validators.required]],
      rowFrom: [null, [Validators.required]],
      rowTo: [null, [Validators.required]],
      columnFrom: [null, [Validators.required, Validators.min(1)]],
      columnTo: [null, [Validators.required, Validators.min(1)]],
      heightFrom: [null, [Validators.required, Validators.min(1)]],
      heightTo: [null, [Validators.required, Validators.min(1)]],
      isAssigned: [true],
    });

    // Handle series type switch
    this.rackForm.get('seriesType')?.valueChanges.subscribe(() => {
      this.rackForm.patchValue({ rowFrom: null, rowTo: null }, { emitEvent: false });
    });
  }

  private hydrateFromNavigation(): void {
    const info = this.navigationInfo ?? {};
    const initialValue =
      info['initialValue'] ||
      info['row'] ||
      window.history.state?.initialValue ||
      window.history.state?.row ||
      {};

    const queryParamId = this.route.snapshot.queryParams['id'];
    const queryParamMode = this.route.snapshot.queryParams['mode'];

    this.isReadOnly = !!info['viewOnly'] || queryParamMode === 'view';
    const incomingReturnUrl = info['returnUrl'] || window.history.state?.info?.returnUrl;
    if (
      typeof incomingReturnUrl === 'string' &&
      incomingReturnUrl.startsWith('/operations/hub-management/bay-master')
    ) {
      this.returnUrl = incomingReturnUrl;
    } else {
      this.returnUrl = '/operations/hub-management/bay-master';
    }
    this.bayId = initialValue?.id || queryParamId || null;
    this.addEditType = this.bayId ? 'Update' : 'Save';

    if (this.bayId) {
      this.loadDetail(this.bayId, initialValue);
    }
  }

  private loadDetail(id: string, fallback: any): void {
    this.loadingDetail = true;
    const payload = {
      include: {
        hub: { select: { id: true, branchCode: true, branchName: true } },
        branch: { select: { id: true, branchCode: true, branchName: true } },
        bayType: { select: { id: true, codeValue: true } },
        type: { select: { id: true, codeValue: true } },
        status: { select: { id: true, codeValue: true } },
        tempRange: { select: { id: true, codeValue: true } },
        restriction: { select: { id: true, codeValue: true } },
        BayMasterDetail: true,
        bayMasterDetail: true,
        racks: true,
      },
    };

    this.hubService.getBayMasterDetail(id, payload).subscribe({
      next: (res: any) => {
        this.loadingDetail = false;
        const data = res?.data?.data || res?.data || fallback;
        this.patchForm(data);
        this.cdr.markForCheck();
      },
      error: () => {
        this.loadingDetail = false;
        this.patchForm(fallback || {});
        this.cdr.markForCheck();
      },
    });
  }

  private patchForm(data: any): void {
    if (!data || Object.keys(data).length === 0) return;

    const branchId = data.branchId || data.hubId || data.branch?.id || data.hub?.id || null;
    const typeId = data.typeId || data.bayTypeId || data.type?.id || data.bayType?.id || null;
    const restrictionId =
      data.restrictionId ||
      data.restriction?.id ||
      (Array.isArray(data.restrictions) ? (data.restrictions[0]?.id || data.restrictions[0]) : null) ||
      null;
    const tempRangeId = data.tempRangeId || data.tempRange?.id || null;

    const branchObj = data.branch || data.hub;
    if (branchObj) {
      this.selectedHubOption = {
        id: branchId,
        nameCode: branchObj.nameCode || branchObj.branchCode || branchObj.branchName || branchId,
      };
    } else if (branchId) {
      this.selectedHubOption = { id: branchId, nameCode: branchId };
    }

    const typeObj = data.type || data.bayType;
    if (typeObj) {
      this.selectedBayTypeOption = { id: typeId, codeValue: typeObj.codeValue || typeId };
    } else if (typeId) {
      this.selectedBayTypeOption = { id: typeId, codeValue: typeId };
    }

    const restrictionObj = data.restriction;
    if (restrictionObj) {
      this.selectedRestrictionOption = { id: restrictionId, codeValue: restrictionObj.codeValue || restrictionId };
    } else if (Array.isArray(data.restrictions) && data.restrictions.length > 0) {
      const first = data.restrictions[0];
      this.selectedRestrictionOption = typeof first === 'object' ? first : { id: first, codeValue: first };
    } else if (restrictionId) {
      this.selectedRestrictionOption = { id: restrictionId, codeValue: restrictionId };
    }

    if (data.tempRange) {
      this.selectedTempRangeOption = { id: tempRangeId, codeValue: data.tempRange.codeValue || tempRangeId };
    } else if (tempRangeId) {
      this.selectedTempRangeOption = { id: tempRangeId, codeValue: tempRangeId };
    }

    const statusVal = typeof data.status === 'string'
      ? data.status
      : (data.status?.codeValue || 'Active');
    this.selectedStatusOption = { id: statusVal, codeValue: statusVal };

    const detailList = data.BayMasterDetail || data.bayMasterDetail || data.racks || [];
    if (Array.isArray(detailList) && detailList.length > 0) {
      this.racksList = detailList.map((r: any, idx: number) => {
        const rowFrom = r.rowFrom !== undefined && r.rowFrom !== null ? String(r.rowFrom) : 'A';
        const rowTo = r.rowTo !== undefined && r.rowTo !== null ? String(r.rowTo) : 'A';
        const seriesType = r.seriesType || (isNaN(Number(rowFrom)) ? 'alpha' : 'numeric');
        return {
          id: r.id || `rack-${idx + 1}`,
          rackName: r.bayCode || r.rackName || `BAY-${idx + 1}`,
          seriesType,
          rowFrom,
          rowTo,
          columnFrom: Number(r.columnFrom) || 1,
          columnTo: Number(r.columnTo) || 1,
          heightFrom: Number(r.heightFrom) || 1,
          heightTo: Number(r.heightTo) || 1,
          isAssigned: r.isAssigned !== undefined ? !!r.isAssigned : true,
        };
      });
      this.activeRackIndex = 0;
    }

    this.bayForm.patchValue(
      {
        bayNumber: data.bayNumber || data.bayCode || '',
        branchId,
        typeId,
        restrictionId,
        tempRangeId,
        status: statusVal,
      },
      { emitEvent: false }
    );

    if (this.isReadOnly) {
      this.bayForm.disable({ emitEvent: false });
    }
  }

  // Rack Capacity Helper
  getRackCapacity(rack: RackConfig): number {
    if (!rack) return 0;
    const rows = this.generateRows(rack.seriesType, rack.rowFrom, rack.rowTo).length;
    const cols = this.generateColumns(rack.columnFrom, rack.columnTo).length;
    const heights = this.generateHeights(rack.heightFrom, rack.heightTo).length;
    return rows * cols * heights;
  }

  // Active Rack Getters & Dimension Helpers
  get currentRack(): RackConfig | null {
    if (!this.racksList.length) return null;
    return this.racksList[this.activeRackIndex] || this.racksList[0];
  }

  get activeRows(): string[] {
    const rack = this.currentRack;
    if (!rack) return [];
    return this.generateRows(rack.seriesType, rack.rowFrom, rack.rowTo);
  }

  get activeColumns(): number[] {
    const rack = this.currentRack;
    if (!rack) return [];
    return this.generateColumns(rack.columnFrom, rack.columnTo);
  }

  get activeHeights(): number[] {
    const rack = this.currentRack;
    if (!rack) return [];
    return this.generateHeights(rack.heightFrom, rack.heightTo);
  }

  /** Descending heights so highest level is displayed at top of front/side view */
  get activeHeightsDesc(): number[] {
    return [...this.activeHeights].reverse();
  }

  get totalRackCells(): number {
    return this.activeRows.length * this.activeColumns.length * this.activeHeights.length;
  }

  get totalBayAssignedCells(): number {
    return this.racksList
      .filter((r) => r.isAssigned)
      .reduce((sum, r) => {
        const rows = this.generateRows(r.seriesType, r.rowFrom, r.rowTo).length;
        const cols = this.generateColumns(r.columnFrom, r.columnTo).length;
        const heights = this.generateHeights(r.heightFrom, r.heightTo).length;
        return sum + rows * cols * heights;
      }, 0);
  }

  get assignedRacksCount(): number {
    return this.racksList.filter((r) => r.isAssigned).length;
  }

  private generateRows(seriesType: 'alpha' | 'numeric', from: string | number, to: string | number): string[] {
    if (!from || !to) return [];
    if (seriesType === 'alpha') {
      const f = String(from).toUpperCase().charCodeAt(0);
      const t = String(to).toUpperCase().charCodeAt(0);
      const start = Math.min(f, t);
      const end = Math.max(f, t);
      const rows: string[] = [];
      for (let c = start; c <= end; c++) {
        rows.push(String.fromCharCode(c));
      }
      return rows;
    } else {
      const start = Math.min(Number(from), Number(to));
      const end = Math.max(Number(from), Number(to));
      const rows: string[] = [];
      for (let i = start; i <= end; i++) {
        rows.push(String(i));
      }
      return rows;
    }
  }

  private generateColumns(from: number, to: number): number[] {
    if (!from || !to) return [];
    const start = Math.min(Number(from), Number(to));
    const end = Math.max(Number(from), Number(to));
    const cols: number[] = [];
    for (let i = start; i <= end; i++) {
      cols.push(i);
    }
    return cols;
  }

  private generateHeights(from: number, to: number): number[] {
    if (!from || !to) return [];
    const start = Math.min(Number(from), Number(to));
    const end = Math.max(Number(from), Number(to));
    const heights: number[] = [];
    for (let i = start; i <= end; i++) {
      heights.push(i);
    }
    return heights;
  }

  // Rack Management & View Trigger
  viewRack(index: number): void {
    this.activeRackIndex = index;
    this.showRackVisualizer = true;
    this.cdr.markForCheck();
  }

  toggleRackVisualizer(): void {
    this.showRackVisualizer = !this.showRackVisualizer;
    this.cdr.markForCheck();
  }

  onRackAssignmentChange(): void {
    this.cdr.markForCheck();
  }

  openAddRackDialog(): void {
    if (this.isReadOnly) return;
    this.rackDialogMode = 'add';
    this.editingRackIndex = null;
    this.rackForm.reset({
      rackName: '',
      seriesType: 'alpha',
      rowFrom: null,
      rowTo: null,
      columnFrom: null,
      columnTo: null,
      heightFrom: null,
      heightTo: null,
      isAssigned: true,
    });
    this.showRackDialog = true;
  }

  openEditRackDialog(index: number, event?: Event): void {
    if (event) event.stopPropagation();
    if (this.isReadOnly) return;
    this.rackDialogMode = 'edit';
    this.editingRackIndex = index;
    const rack = this.racksList[index];
    this.rackForm.patchValue({
      rackName: rack.rackName,
      seriesType: rack.seriesType,
      rowFrom: rack.rowFrom,
      rowTo: rack.rowTo,
      columnFrom: rack.columnFrom,
      columnTo: rack.columnTo,
      heightFrom: rack.heightFrom,
      heightTo: rack.heightTo,
      isAssigned: rack.isAssigned,
    });
    this.showRackDialog = true;
  }

  saveRackDialog(): void {
    if (this.rackForm.invalid) {
      this.rackForm.markAllAsTouched();
      return;
    }
    const val = this.rackForm.value;
    const newRack: RackConfig = {
      rackName: val.rackName,
      seriesType: val.seriesType,
      rowFrom: val.rowFrom,
      rowTo: val.rowTo,
      columnFrom: Number(val.columnFrom),
      columnTo: Number(val.columnTo),
      heightFrom: Number(val.heightFrom),
      heightTo: Number(val.heightTo),
      isAssigned: !!val.isAssigned,
    };

    if (this.rackDialogMode === 'add') {
      newRack.id = `rack-${Date.now()}`;
      this.racksList = [...this.racksList, newRack];
      this.activeRackIndex = this.racksList.length - 1;
    } else if (this.editingRackIndex !== null) {
      newRack.id = this.racksList[this.editingRackIndex].id;
      this.racksList[this.editingRackIndex] = newRack;
      this.racksList = [...this.racksList];
    }

    this.showRackDialog = false;
    this.cdr.markForCheck();
  }

  deleteRack(index: number, event?: Event): void {
    if (event) event.stopPropagation();
    if (this.isReadOnly) return;
    this.racksList.splice(index, 1);
    this.racksList = [...this.racksList];
    if (this.racksList.length === 0) {
      this.showRackVisualizer = false;
      this.activeRackIndex = 0;
    } else if (this.activeRackIndex >= this.racksList.length) {
      this.activeRackIndex = this.racksList.length - 1;
    }
    this.cdr.markForCheck();
  }

  get dialogPreviewCapacity(): number {
    const val = this.rackForm.value;
    if (!val.rowFrom || !val.rowTo || !val.columnFrom || !val.columnTo || !val.heightFrom || !val.heightTo) return 0;
    const rows = this.generateRows(val.seriesType, val.rowFrom, val.rowTo).length;
    const cols = this.generateColumns(val.columnFrom, val.columnTo).length;
    const heights = this.generateHeights(val.heightFrom, val.heightTo).length;
    return rows * cols * heights;
  }

  // View Switcher
  setView(mode: CadViewMode): void {
    this.activeView = mode;
    this.cdr.markForCheck();
  }

  // 3D Isometric Math (Clean & Minimalist)
  get isometricViewBox(): string {
    const cols = this.activeColumns.length;
    const rows = this.activeRows.length;
    const heights = this.activeHeights.length;
    const width = (cols + rows) * 45 + 160;
    const height = (cols + rows) * 22 + heights * 32 + 140;
    return `0 0 ${width} ${height}`;
  }

  get isometricCells(): Array<{
    row: string;
    col: number;
    height: number;
    topPolygon: string;
    leftPolygon: string;
    rightPolygon: string;
    center: { x: number; y: number };
    code: string;
  }> {
    const rack = this.currentRack;
    if (!rack) return [];

    const rows = this.activeRows;
    const cols = this.activeColumns;
    const heights = this.activeHeights;

    const cw = 30; // cell width
    const cd = 20; // cell depth
    const ch = 26; // cell height
    const cos30 = 0.866025;
    const sin30 = 0.5;

    const originX = rows.length * cd * cos30 + 80;
    const originY = heights.length * ch + 40;

    const isoPoint = (cIdx: number, rIdx: number, hIdx: number) => {
      const x = (cIdx * cw - rIdx * cd) * cos30 + originX;
      const y = (cIdx * cw + rIdx * cd) * sin30 - hIdx * ch + originY;
      return { x, y };
    };

    const cells: any[] = [];

    for (let rIdx = 0; rIdx < rows.length; rIdx++) {
      for (let cIdx = 0; cIdx < cols.length; cIdx++) {
        for (let hIdx = 0; hIdx < heights.length; hIdx++) {
          const row = rows[rIdx];
          const col = cols[cIdx];
          const height = heights[hIdx];

          const p000 = isoPoint(cIdx, rIdx, hIdx);
          const p100 = isoPoint(cIdx + 1, rIdx, hIdx);
          const p110 = isoPoint(cIdx + 1, rIdx + 1, hIdx);
          const p010 = isoPoint(cIdx, rIdx + 1, hIdx);

          const p001 = isoPoint(cIdx, rIdx, hIdx + 1);
          const p101 = isoPoint(cIdx + 1, rIdx, hIdx + 1);
          const p111 = isoPoint(cIdx + 1, rIdx + 1, hIdx + 1);
          const p011 = isoPoint(cIdx, rIdx + 1, hIdx + 1);

          const topPolygon = `${p001.x},${p001.y} ${p101.x},${p101.y} ${p111.x},${p111.y} ${p011.x},${p011.y}`;
          const leftPolygon = `${p010.x},${p010.y} ${p110.x},${p110.y} ${p111.x},${p111.y} ${p011.x},${p011.y}`;
          const rightPolygon = `${p100.x},${p100.y} ${p110.x},${p110.y} ${p111.x},${p111.y} ${p101.x},${p101.y}`;

          cells.push({
            row,
            col,
            height,
            topPolygon,
            leftPolygon,
            rightPolygon,
            center: { x: (p001.x + p111.x) / 2, y: (p001.y + p111.y) / 2 },
            code: `${row}-${col}`,
          });
        }
      }
    }

    return cells;
  }

  // Form Submission
  hasError(controlName: string, errorCode: string): boolean {
    const ctrl = this.bayForm.get(controlName);
    return !!(ctrl && ctrl.invalid && ctrl.touched && ctrl.hasError(errorCode));
  }

  private markAllTouched(group: FormGroup): void {
    Object.values(group.controls).forEach((ctrl: AbstractControl) => {
      ctrl.markAsTouched();
    });
  }

  onSubmit(): void {
    this.markAllTouched(this.bayForm);
    if (this.bayForm.invalid) {
      this.utilityService.showWarn(
        this.t('errorMessages.pleaseFixValidationErrors', 'Please fix the validation errors before saving.')
      );
      return;
    }

    const assignedRacks = this.racksList.filter((r) => r.isAssigned !== false);
    if (!this.racksList.length || !assignedRacks.length) {
      this.utilityService.showWarn(
        this.t('errorMessages.atLeastOneRackRequired', 'Please add and assign at least one rack configuration before saving.')
      );
      return;
    }

    const raw = this.bayForm.getRawValue();

    const bayMasterDetail = assignedRacks.map((r) => {
      const rowCount = this.generateRows(r.seriesType, r.rowFrom, r.rowTo).length || 1;
      const colCount = this.generateColumns(r.columnFrom, r.columnTo).length || 1;
      const heightCount = this.generateHeights(r.heightFrom, r.heightTo).length || 1;
      const totalSlots = rowCount * colCount * heightCount;

      return {
        bayCode: r.rackName || '',
        rowFrom: String(r.rowFrom ?? ''),
        rowTo: String(r.rowTo ?? ''),
        columnFrom: String(r.columnFrom ?? ''),
        columnTo: String(r.columnTo ?? ''),
        heightFrom: String(r.heightFrom ?? ''),
        heightTo: String(r.heightTo ?? ''),
        totalSlots: String(totalSlots),
      };
    });

    const statusValue = this.selectedStatusOption?.codeValue || (typeof raw.status === 'string' ? raw.status : 'Active');

    const payload: any = {
      branchId: raw.branchId,
      typeId: raw.typeId,
      restrictionId: raw.restrictionId || null,
      tempRangeId: raw.tempRangeId || null,
      status: statusValue,
      BayMasterDetail: bayMasterDetail,
    };

    this.submitting = true;
    this.cdr.markForCheck();

    const call$ = this.bayId
      ? this.hubService.updateBayMaster(payload, this.bayId)
      : this.hubService.addBayMaster(payload);

    call$.subscribe({
      next: () => {
        this.submitting = false;
        this.utilityService.showSuccess(
          this.bayId
            ? this.t('info.updatedSuccessfully', 'Bay updated successfully.')
            : this.t('info.savedSuccessfully', 'Bay saved successfully.')
        );
        this.navigateBack();
      },
      error: (err: any) => {
        this.submitting = false;
        this.cdr.markForCheck();
        this.utilityService.showError(
          err?.error?.message ||
          this.t('errorMessages.saveFailed', 'Failed to save bay. Please try again.')
        );
      },
    });
  }

  navigateBack(): void {
    const targetUrl =
      this.returnUrl &&
      typeof this.returnUrl === 'string' &&
      this.returnUrl.startsWith('/operations/hub-management/bay-master')
        ? this.returnUrl
        : '/operations/hub-management/bay-master';
    this.router.navigateByUrl(targetUrl);
  }
}
