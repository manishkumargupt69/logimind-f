import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy, ChangeDetectorRef, OnInit, OnDestroy, OnChanges, SimpleChanges
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { JobSheetFacadeService } from '../../job-sheet-facade.service';
import type { DropdownOption } from '../../job-sheet.interfaces';
import { UtilityService } from '@/layout/service/utility.service';

@Component({
  selector: 'app-step2-complaints',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, primeNgModules],
  templateUrl: './step2-complaints.component.html'
})
export class Step2ComplaintsComponent implements OnInit, OnDestroy, OnChanges {
  readonly translationService = inject(TranslationService);
  readonly t = this.translationService.translate.bind(this.translationService);
  private facade = inject(JobSheetFacadeService);
  private cdr = inject(ChangeDetectorRef);
  private utilityService = inject(UtilityService);

  @Input({ required: true }) formArray!: FormArray;
  @Input() workGroupOptions: DropdownOption[] = [];
  @Input() isReadOnly = false;

  @Output() addComplaint = new EventEmitter<void>();
  @Output() removeComplaint = new EventEmitter<number>();

  rowWorkItemOptions: { [index: number]: DropdownOption[] } = {};
  private formArraySubscription?: Subscription;

  ngOnInit(): void {
    this.loadInitialWorkItems();
    this.formArraySubscription = this.formArray.valueChanges.subscribe(() => {
      this.formArray.controls.forEach((ctrl, index) => {
        const workGroupId = ctrl.get('workGroupId')?.value;
        if (workGroupId && !this.rowWorkItemOptions[index]) {
          this.loadWorkItemsForRow(index, workGroupId);
        }
      });
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['formArray']) {
      this.loadInitialWorkItems();
    }
  }

  ngOnDestroy(): void {
    this.formArraySubscription?.unsubscribe();
  }

  loadInitialWorkItems(): void {
    if (this.formArray && this.formArray.controls) {
      this.formArray.controls.forEach((ctrl, index) => {
        const workGroupId = ctrl.get('workGroupId')?.value;
        if (workGroupId) {
          this.loadWorkItemsForRow(index, workGroupId);
        }
      });
    }
  }

  loadWorkItemsForRow(index: number, workGroupId: string, search: string = ''): void {
    if (!workGroupId) {
      this.rowWorkItemOptions[index] = [];
      this.cdr.markForCheck();
      return;
    }
    this.facade.getItemsByWorkGroup(workGroupId, search).subscribe({
      next: (options) => {
        this.rowWorkItemOptions[index] = options;
        this.cdr.markForCheck();
      },
      error: () => {
        this.rowWorkItemOptions[index] = [];
        this.cdr.markForCheck();
      }
    });
  }

  onWorkGroupChange(index: number): void {
    const row = this.formArray.at(index);
    if (row) {
      row.get('workItemId')?.setValue(null);
      const workGroupId = row.get('workGroupId')?.value;
      this.loadWorkItemsForRow(index, workGroupId);
    }
  }

  onWorkItemFilter(event: any, index: number): void {
    const search = event?.filter || '';
    const row = this.formArray.at(index);
    const workGroupId = row?.get('workGroupId')?.value;
    if (workGroupId) {
      this.loadWorkItemsForRow(index, workGroupId, search);
    }
  }

  onWorkItemChange(index: number): void {
    const row = this.formArray.at(index);
    if (!row) return;

    const workItemId = row.get('workItemId')?.value;
    if (!workItemId) return;

    const isDuplicate = this.formArray.controls.some((ctrl, idx) => {
      return idx !== index && ctrl.get('workItemId')?.value === workItemId;
    });

    if (isDuplicate) {
      this.utilityService.showWarn(this.t('errorMessages.duplicateWorkItem', 'This work item is already selected.'));
      row.get('workItemId')?.setValue(null);
      this.cdr.markForCheck();
    }
  }
}
