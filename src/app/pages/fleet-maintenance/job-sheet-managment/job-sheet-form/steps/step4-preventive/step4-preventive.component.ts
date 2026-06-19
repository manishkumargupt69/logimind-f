import {
  Component, Input, Output, EventEmitter, ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule, FormArray, FormGroup } from '@angular/forms';
import { primeNgModules } from '@/importPrimeNg';
import { TranslationService } from '@/core/i18n/translation.service';
import { inject } from '@angular/core';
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

  @Input({ required: true }) formArray!: FormArray;
  @Input({ required: true }) pmForm!: FormGroup;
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
}
