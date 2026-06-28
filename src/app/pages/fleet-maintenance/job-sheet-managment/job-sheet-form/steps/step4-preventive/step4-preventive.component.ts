import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, ChangeDetectorRef, OnInit, OnChanges, SimpleChanges,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';
import type { DropdownOption } from '../../job-sheet.interfaces';
import { JobSheetFormStore } from '../../job-sheet-form.store';
import { environment } from 'src/environment/environment';
import { LazyDropdownComponent } from '@/shared/lazy-dropdown/lazy-dropdown.component';

/** Event payload when the user opens the material management dialog for a row. */
export interface OpenManageMaterialEvent {
  rowIndex: number;
  workItemId: string;
  workItemName: string;
}


@Component({
  selector: 'app-step4-preventive',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules, LazyDropdownComponent],
  templateUrl: './step4-preventive.component.html',
  styles: [`
    .pm-table-filter-bar {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      margin-bottom: 0.5rem;
    }
    .pm-search-wrap {
      position: relative;
      width: clamp(11rem, 24vw, 14rem);
      min-width: 9rem;
    }
    .pm-search-input {
      width: 100%;
      height: 2rem;
      font-size: 13px;
      border-radius: 6px;
      padding-right: 2rem;
    }
    .pm-search-icon {
      position: absolute;
      right: 0.65rem;
      top: 50%;
      transform: translateY(-50%);
      color: #94a3b8;
      font-size: 12px;
      pointer-events: none;
    }
    .pm-filter-clear-btn {
      height: 2rem;
      width: 2rem;
      padding: 0;
      display: flex;
      align-items: center;
      justify-content: center;
    }
  `]
})

export class Step4PreventiveComponent implements OnInit, OnChanges {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  readonly store = inject(JobSheetFormStore);
  private fb = inject(FormBuilder);
  private facade = inject(JobSheetFacadeService);
  private cdr = inject(ChangeDetectorRef);

  @Input({ required: true }) formArray!: FormArray;
  @Input({ required: true }) pmForm!: FormGroup;
  @Input({ required: true }) mechanics!: FormArray;
  @Input() driverComplaints!: FormArray;
  workItemOptions: DropdownOption[] = [];
  @Input() workGroupOptions: DropdownOption[] = [];
  @Input() filteredDialogWorkItemOptions: DropdownOption[] = [];
  @Input() pmLoading = false;
  @Input() pmScheduleLoaded = false;
  @Input() showPmFormPanel = false;
  @Input() editingPmIndex: number | null = null;
  @Input() isReadOnly = false;

  // ── Inline Material Assignment (mirroring mechanic pattern) ──────────────
  /** The shared materials FormArray from the store — same source as Step 6. */
  @Input({ required: true }) materials!: FormArray;
  /** Material add/edit form (store.materialForm) driven by the parent. */
  @Input({ required: true }) materialForm!: FormGroup;
  @Input() materialItemSubGroupOptions: DropdownOption[] = [];
  @Input() materialItemOptions: DropdownOption[] = [];
  @Input() materialItemGroupOptions: DropdownOption[] = [];
  @Input() showManageMaterialDialog = false;
  @Input() showMaterialFormPanel = false;
  @Input() editingMaterialIndex: number | null = null;
  @Input() activeMaterialWorkItemId: string | null = null;
  @Input() activeMaterialWorkItemName = '';
  @Input() materialLoadingInline = false;
  @Input() storeIdHasValue = false;
  /** Needed so the Work Item dropdown in the material form is populated. */
  @Input() selectedPreventiveMaintenances: any[] = [];

  @Output() openAddPmDialog = new EventEmitter<void>();
  @Output() openEditPmDialog = new EventEmitter<number>();
  @Output() closePmDialog = new EventEmitter<void>();
  @Output() savePmDialog = new EventEmitter<void>();
  @Output() workGroupChange = new EventEmitter<boolean>();
  @Output() workItemFilter = new EventEmitter<any>();
  @Output() removePmItem = new EventEmitter<number>();

  // Material outputs — all business logic lives in the parent.
  @Output() openManageMaterial = new EventEmitter<OpenManageMaterialEvent>();
  @Output() openAddMaterialForWorkItem = new EventEmitter<void>();
  @Output() closeMaterialForWorkItem = new EventEmitter<void>();
  @Output() saveMaterialForWorkItem = new EventEmitter<void>();
  @Output() removeMaterialForWorkItem = new EventEmitter<number>();
  @Output() manageMaterialDialogVisibleChange = new EventEmitter<boolean>();
  @Output() materialItemGroupChange = new EventEmitter<void>();
  @Output() materialItemSubGroupChange = new EventEmitter<void>();
  @Output() materialItemChange = new EventEmitter<void>();

  // PM Form lazy dropdown state
  selectedWorkGroupData: any = null;
  selectedWorkItemData: any = null;

  workGroupEndpoint = environment.baseUrls.api + 'itemWorkSubGroup/search-itemWorkSubGroup';
  workItemEndpoint = environment.baseUrls.api + 'item/search-item';

  workGroupPayload = {
    page: 1, limit: 25,
    select: {
      id: true, itemWorkGroupMasterId: true,
      itemWorkSubGroup: { select: { id: true, codeType: true, codeValue: true } }
    },
    filters: { itemWorkGroupMaster: { itemWorkGroup: { codeValue: 'Fleet Maintenance' } } }
  };

  get workItemPayload(): any {
    const wgId = this.pmForm?.get('workGroupId')?.value;
    return {
      page: 1, limit: 100, sortBy: 'nameCode', sortOrder: 'asc',
      select: { id: true, nameCode: true, itemName: true, itemCode: true },
      filters: wgId ? { workSubGroupId: { equals: wgId } } : {}
    };
  }

  workGroupResponseTransform = (res: any) => {
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.itemWorkSubGroup?.codeValue || item.codeValue || 'Unknown Group',
      value: item.id
    }));
  };

  workItemResponseTransform = (res: any) => {
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.nameCode || item.itemName || item.itemCode || 'Unknown Item',
      value: item.id
    }));
  };

  onLocalWorkGroupChange(event: any): void {
    this.selectedWorkGroupData = event.data;
    this.workGroupChange.emit(false);
  }

  onLocalWorkItemChange(event: any): void {
    this.selectedWorkItemData = event.data;
  }

  // Material Form lazy dropdown state
  selectedItemGroupData: any = null;
  selectedItemSubGroupData: any = null;
  selectedItemData: any = null;

  itemGroupEndpoint = environment.baseUrls.api + 'itemGroup/search-itemGroup';
  itemSubGroupEndpoint = environment.baseUrls.api + 'itemSubGroup/search-itemSubGroup';
  itemEndpoint = environment.baseUrls.api + 'item/search-item';

  get itemGroupPayload() {
    return {
      page: 1, limit: 100, sortBy: 'nameCode', sortOrder: 'asc',
      select: { id: true, nameCode: true, itemGroupName: true }
    };
  }

  get itemSubGroupPayload() {
    const igId = this.materialForm?.get('itemGroupId')?.value;
    return {
      page: 1, limit: 100, sortBy: 'codeValue', sortOrder: 'asc',
      select: { id: true, codeValue: true },
      filters: igId ? { itemGroupId: { equals: igId } } : {}
    };
  }

  get itemPayload() {
    const isgId = this.materialForm?.get('itemSubGroupId')?.value;
    return {
      page: 1, limit: 100, sortBy: 'nameCode', sortOrder: 'asc',
      select: { id: true, nameCode: true, itemName: true, itemCode: true },
      filters: isgId ? { itemSubGroupId: { equals: isgId } } : {}
    };
  }

  itemGroupResponseTransform = (res: any) => {
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.nameCode || item.itemGroupName || 'Unknown Group',
      value: item.id
    }));
  };

  itemSubGroupResponseTransform = (res: any) => {
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.codeValue || 'Unknown Sub Group',
      value: item.id
    }));
  };

  itemResponseTransform = (res: any) => {
    const data = res?.data?.data || [];
    return data.map((item: any) => ({
      label: item.nameCode || item.itemName || item.itemCode || 'Unknown Item',
      value: item.id
    }));
  };

  onLocalItemGroupChange(event: any): void {
    this.selectedItemGroupData = event.data;
    this.materialItemGroupChange.emit();
  }

  onLocalItemSubGroupChange(event: any): void {
    this.selectedItemSubGroupData = event.data;
    this.materialItemSubGroupChange.emit();
  }

  onLocalItemChange(event: any): void {
    this.selectedItemData = event.data;
    this.materialItemChange.emit();
  }

  ngOnInit(): void {
    this.syncDriverComplaintsToWorkList();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['pmScheduleLoaded'] && changes['pmScheduleLoaded'].currentValue === true) {
      this.syncDriverComplaintsToWorkList();
    }
  }

  syncDriverComplaintsToWorkList(): void {
    if (this.isReadOnly) return;
    if (!this.driverComplaints || !this.formArray) return;

    // 1. Get the list of workItemIds from driverComplaints that have moveToWorkList === true
    const activeComplaintWorkItemIds = new Set(
      this.driverComplaints.controls
        .filter(ctrl => ctrl.get('moveToWorkList')?.value === true && ctrl.get('workItemId')?.value)
        .map(ctrl => ctrl.get('workItemId')?.value)
    );

    // 2. Remove any items in Maintenances (formArray) that came from driver complaints but are no longer active/selected
    for (let i = this.formArray.length - 1; i >= 0; i--) {
      const ctrl = this.formArray.at(i);
      const isComplaintItem = ctrl.get('remarks')?.value === 'From Driver Complaint';
      const workItemId = ctrl.get('workItemId')?.value;
      if (isComplaintItem && !activeComplaintWorkItemIds.has(workItemId)) {
        this.formArray.removeAt(i);
      }
    }

    // 3. Find active complaint items to add (not already present in formArray)
    const newComplaintControls: any[] = [];
    this.driverComplaints.controls.forEach(ctrl => {
      if (ctrl.get('moveToWorkList')?.value !== true) return;
      const workItemId = ctrl.get('workItemId')?.value;
      if (!workItemId) return;

      const exists = this.formArray.controls.some(
        pmCtrl => pmCtrl.get('workItemId')?.value === workItemId
      );

      if (!exists) {
        newComplaintControls.push(ctrl);
      }
    });

    const finishSync = () => {
      // 4. Update line numbers of all items in the work list
      this.formArray.controls.forEach((ctrl, idx) => {
        ctrl.get('lineNo')?.setValue(idx + 1);
      });
      this.cdr.markForCheck();
    };

    if (newComplaintControls.length > 0) {
      const newWorkItemIds = newComplaintControls.map(ctrl => ctrl.get('workItemId')?.value);
      if (this.store.vehicleNumber) {
        this.facade.getPreviousWorkDone(newWorkItemIds, this.store.vehicleNumber, newWorkItemIds.length).subscribe({
          next: (resData) => {
            const latestWorkMap = new Map<string, any>();
            (resData || []).forEach((work: any) => {
              const wId = work.workItem?.id || work.workItemId;
              if (wId && !latestWorkMap.has(wId)) {
                latestWorkMap.set(wId, work);
              }
            });

            newComplaintControls.forEach(ctrl => {
              const workItemId = ctrl.get('workItemId')?.value;
              const workGroupId = ctrl.get('workGroupId')?.value;
              const workGroupOpt = this.workGroupOptions.find(o => o.value === workGroupId);
              const workItemOpt = this.workItemOptions.find(o => o.value === workItemId);

              // Resolve schedule config if this matches one
              const sched = this.store.findScheduleDetail(workItemId);
              const everyRunKm = sched?.everyRunKm || null;
              const periodDays = sched?.periodDays || null;
              const mandatory = sched?.mandatory || false;

              const lastWork = latestWorkMap.get(workItemId);
              let lastJobKmRunVal: number | null = null;
              let lastJobDateVal: string | null = null;
              let lastJobSheetNumberVal: string | null = null;

              if (lastWork) {
                lastJobKmRunVal = lastWork.kmReading ?? null;
                lastJobDateVal = lastWork.currentDate || lastWork.createdAt || null;
                lastJobSheetNumberVal = lastWork.jobSheet?.jobSheetNumber || lastWork.jobSheetId || null;
              }

              const res = this.store.calculateDueStatusWithValues({
                lastJobKmRun: lastJobKmRunVal !== null ? lastJobKmRunVal : 0,
                lastJobDate: lastJobDateVal || this.store.vehicleInfo?.registrationDate || null,
                everyRunKm: everyRunKm,
                periodDays: periodDays,
                currentKm: this.store.currentKm
              });
              const overdueKmVal = res.overDueKm !== undefined ? res.overDueKm : null;
              const overdueDaysVal = res.overDueDays !== undefined ? res.overDueDays : null;
              const isDue = (overdueKmVal !== null && overdueKmVal > 0) || (overdueDaysVal !== null && overdueDaysVal > 0);

              const pmGroup = this.fb.group({
                id: [null as string | null],
                lineNo: [this.formArray.length + 1],
                selected: [isDue],
                additional: [true],
                scheduleDetailId: [sched?.id || null],
                workGroupId: [workGroupId, Validators.required],
                workItemId: [workItemId, Validators.required],
                lastJobDate: [lastJobDateVal],
                lastJobKmRun: [lastJobKmRunVal],
                lastJobSheetNumber: [lastJobSheetNumberVal],
                dueKm: [everyRunKm ? ((lastJobKmRunVal !== null ? lastJobKmRunVal : 0) + everyRunKm) : null],
                dueDate: [res.dueDate || null],
                overdueKm: [overdueKmVal],
                overdueDays: [overdueDaysVal],
                remarks: ['From Driver Complaint'],
                workGroupName: [ctrl.get('workGroupName')?.value || workGroupOpt?.label || ''],
                workItemName: [ctrl.get('workItemName')?.value || workItemOpt?.label || ''],
                everyRunKm: [everyRunKm],
                periodDays: [periodDays],
                mandatory: [mandatory]
              });
              this.formArray.push(pmGroup);
            });
            finishSync();
          },
          error: () => {
            // fallback if API errors out
            newComplaintControls.forEach(ctrl => {
              const workItemId = ctrl.get('workItemId')?.value;
              const workGroupId = ctrl.get('workGroupId')?.value;
              const workGroupOpt = this.workGroupOptions.find(o => o.value === workGroupId);
              const workItemOpt = this.workItemOptions.find(o => o.value === workItemId);
              const sched = this.store.findScheduleDetail(workItemId);

              const pmGroup = this.fb.group({
                id: [null as string | null],
                lineNo: [this.formArray.length + 1],
                selected: [false],
                additional: [true],
                scheduleDetailId: [sched?.id || null],
                workGroupId: [workGroupId, Validators.required],
                workItemId: [workItemId, Validators.required],
                lastJobDate: [null as string | null],
                lastJobKmRun: [null as number | null],
                lastJobSheetNumber: [null as string | null],
                dueKm: [null as number | null],
                dueDate: [null as string | null],
                overdueKm: [null as number | null],
                overdueDays: [null as number | null],
                remarks: ['From Driver Complaint'],
                workGroupName: [ctrl.get('workGroupName')?.value || workGroupOpt?.label || ''],
                workItemName: [ctrl.get('workItemName')?.value || workItemOpt?.label || ''],
                everyRunKm: [sched?.everyRunKm || null],
                periodDays: [sched?.periodDays || null],
                mandatory: [sched?.mandatory || false]
              });
              this.formArray.push(pmGroup);
            });
            finishSync();
          }
        });
      } else {
        // Fallback if vehicleNumber is not set
        newComplaintControls.forEach(ctrl => {
          const workItemId = ctrl.get('workItemId')?.value;
          const workGroupId = ctrl.get('workGroupId')?.value;
          const workGroupOpt = this.workGroupOptions.find(o => o.value === workGroupId);
          const workItemOpt = this.workItemOptions.find(o => o.value === workItemId);
          const sched = this.store.findScheduleDetail(workItemId);

          const pmGroup = this.fb.group({
            id: [null as string | null],
            lineNo: [this.formArray.length + 1],
            selected: [false],
            additional: [true],
            scheduleDetailId: [sched?.id || null],
            workGroupId: [workGroupId, Validators.required],
            workItemId: [workItemId, Validators.required],
            lastJobDate: [null as string | null],
            lastJobKmRun: [null as number | null],
            lastJobSheetNumber: [null as string | null],
            dueKm: [null as number | null],
            dueDate: [null as string | null],
            overdueKm: [null as number | null],
            overdueDays: [null as number | null],
            remarks: ['From Driver Complaint'],
            workGroupName: [ctrl.get('workGroupName')?.value || workGroupOpt?.label || ''],
            workItemName: [ctrl.get('workItemName')?.value || workItemOpt?.label || ''],
            everyRunKm: [sched?.everyRunKm || null],
            periodDays: [sched?.periodDays || null],
            mandatory: [sched?.mandatory || false]
          });
          this.formArray.push(pmGroup);
        });
        finishSync();
      }
    } else {
      finishSync();
    }
  }





  // --- Local search filter for PM table (same design as master-list global search) ---
  filterGlobal = signal('');

  get filteredPmControls(): { ctrl: any; originalIndex: number }[] {
    const term = this.filterGlobal().toLowerCase().trim();
    return this.formArray.controls
      .map((ctrl, idx) => ({ ctrl, originalIndex: idx }))
      .filter(({ ctrl }) => {
        if (!term) return true;
        const wg = (ctrl.get('workGroupName')?.value ?? '').toLowerCase();
        const wi = (ctrl.get('workItemName')?.value ?? '').toLowerCase();
        const rem = (ctrl.get('remarks')?.value ?? '').toLowerCase();
        return wg.includes(term) || wi.includes(term) || rem.includes(term);
      });
  }

  // --- Inline Mechanic Assignment State ---
  showManageMechanicsDialog = false;
  activeRowIndex: number | null = null;
  activeWorkGroupId: string | null = null;
  activeWorkGroupName = '';
  activeWorkItemId: string | null = null;
  activeWorkItemName = '';
  filteredMechanics: DropdownOption[] = [];
  selectedMechanicId: string | null = null;
  selectedMechanicDetails: any = null;
  mechanicLoading = false;

  getMechanicsForWorkItem(workItemId: string): any[] {
    if (!this.mechanics || !workItemId) return [];
    return this.mechanics.controls
      .map((ctrl, index) => ({ value: ctrl.value, index }))
      .filter(item => item.value.workItemId === workItemId);
  }

  /** Returns all material rows linked to the given workItemId. */
  getMaterialsForWorkItem(workItemId: string): any[] {
    if (!this.materials || !workItemId) return [];
    return this.materials.controls
      .map((ctrl, index) => ({ value: ctrl.getRawValue(), index }))
      .filter(item => item.value.workItemId === workItemId);
  }

  get missingSkillGroups(): string[] {
    if (!this.formArray || !this.mechanics) return [];
    const pmGroups = new Set<string>();
    this.formArray.controls.forEach(ctrl => {
      if (ctrl.get('selected')?.value) {
        const wgName = ctrl.get('workGroupName')?.value;
        if (wgName) pmGroups.add(wgName);
      }
    });

    const mechanicGroups = new Set<string>();
    this.mechanics.controls.forEach(ctrl => {
      const wgName = ctrl.get('workSubGroupName')?.value;
      if (wgName) mechanicGroups.add(wgName);
    });

    return Array.from(pmGroups).filter(group => !mechanicGroups.has(group));
  }

  openManageMechanics(index: number, workGroupId: string, workGroupName: string): void {
    this.activeRowIndex = index;
    this.activeWorkGroupId = workGroupId;
    this.activeWorkGroupName = workGroupName;

    const ctrl = this.formArray?.at(index);
    this.activeWorkItemId = ctrl?.get('workItemId')?.value || null;
    this.activeWorkItemName = ctrl?.get('workItemName')?.value || '';

    this.selectedMechanicId = null;
    this.selectedMechanicDetails = null;
    this.filteredMechanics = [];
    this.showManageMechanicsDialog = true;
    this.mechanicLoading = true;
    this.cdr.markForCheck();

    this.facade.searchMechanics(workGroupId).subscribe({
      next: (options) => {
        this.filteredMechanics = options;
        this.mechanicLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.mechanicLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  onMechanicSelect(event: any): void {
    const mechanicId = event?.value;
    if (!mechanicId) {
      this.selectedMechanicDetails = null;
      return;
    }
    const option = this.filteredMechanics.find(o => o.value === mechanicId);
    this.selectedMechanicDetails = option?.data || null;
    this.cdr.markForCheck();
  }

  assignMechanic(): void {
    if (!this.selectedMechanicId || !this.selectedMechanicDetails || !this.activeWorkGroupId || !this.activeWorkItemId) return;

    // Check if mechanic is already assigned to this work item
    const alreadyAssigned = this.getMechanicsForWorkItem(this.activeWorkItemId).some(
      item => item.value.mechanicId === this.selectedMechanicId
    );

    if (alreadyAssigned) {
      this.selectedMechanicId = null;
      this.selectedMechanicDetails = null;
      this.cdr.markForCheck();
      return;
    }

    const data = this.selectedMechanicDetails;
    const group = this.fb.group({
      id: [null],
      mechanicId: [data.id, Validators.required],
      name: [data.name || data.nameCode || ''],
      email: [data.email || ''],
      phone: [data.phone || ''],
      mechanicType: [data.mechanicType?.codeValue || ''],
      workSubGroupId: [this.activeWorkGroupId],
      workSubGroupName: [this.activeWorkGroupName],
      workItemId: [this.activeWorkItemId]
    });

    this.mechanics.push(group);
    this.selectedMechanicId = null;
    this.selectedMechanicDetails = null;
    this.cdr.markForCheck();
  }

  removeMechanic(mechanicIndex: number): void {
    if (this.isReadOnly) return;
    this.mechanics.removeAt(mechanicIndex);
    this.cdr.markForCheck();
  }
}
