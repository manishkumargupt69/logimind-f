import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, ChangeDetectorRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';
import type { DropdownOption } from '../../job-sheet.interfaces';

@Component({
  selector: 'app-step4-preventive',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules],
  templateUrl: './step4-preventive.component.html'
})
export class Step4PreventiveComponent {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private fb = inject(FormBuilder);
  private facade = inject(JobSheetFacadeService);
  private cdr = inject(ChangeDetectorRef);

  @Input({ required: true }) formArray!: FormArray;
  @Input({ required: true }) pmForm!: FormGroup;
  @Input({ required: true }) mechanics!: FormArray;
  @Input() workGroupOptions: DropdownOption[] = [];
  @Input() filteredDialogWorkItemOptions: DropdownOption[] = [];
  @Input() pmLoading = false;
  @Input() pmScheduleLoaded = false;
  @Input() showPmFormPanel = false;
  @Input() editingPmIndex: number | null = null;
  @Input() isReadOnly = false;

  @Output() openAddPmDialog = new EventEmitter<void>();
  @Output() openEditPmDialog = new EventEmitter<number>();
  @Output() closePmDialog = new EventEmitter<void>();
  @Output() savePmDialog = new EventEmitter<void>();
  @Output() workGroupChange = new EventEmitter<boolean>();
  @Output() workItemFilter = new EventEmitter<any>();
  @Output() removePmItem = new EventEmitter<number>();

  // Inline Mechanic Assignment State
  showManageMechanicsDialog = false;
  activeRowIndex: number | null = null;
  activeWorkGroupId: string | null = null;
  activeWorkGroupName = '';
  filteredMechanics: DropdownOption[] = [];
  selectedMechanicId: string | null = null;
  selectedMechanicDetails: any = null;
  mechanicLoading = false;

  getMechanicsForGroup(workGroupId: string): any[] {
    if (!this.mechanics) return [];
    return this.mechanics.controls
      .map((ctrl, index) => ({ value: ctrl.value, index }))
      .filter(item => item.value.workSubGroupId === workGroupId);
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
    if (!this.selectedMechanicId || !this.selectedMechanicDetails || !this.activeWorkGroupId) return;

    // Check if mechanic is already assigned to this group
    const alreadyAssigned = this.getMechanicsForGroup(this.activeWorkGroupId).some(
      item => item.value.mechanicId === this.selectedMechanicId
    );

    if (alreadyAssigned) {
      this.selectedMechanicId = null;
      this.selectedMechanicDetails = null;
      this.cdr.markForCheck();
      return;
    }

    let workItemId = '';
    if (this.activeRowIndex !== null && this.activeRowIndex !== undefined) {
      const pmCtrl = this.formArray.at(this.activeRowIndex);
      if (pmCtrl) {
        workItemId = pmCtrl.get('workItemId')?.value || '';
      }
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
      workItemId: [workItemId]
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
